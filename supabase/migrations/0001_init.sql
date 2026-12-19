-- =====================================================================
-- COI Tracker MVP — initial schema
-- Put this in: supabase/migrations/0001_init.sql
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Enums ----------
create type member_role        as enum ('owner', 'admin', 'member');
create type coverage_type      as enum ('general_liability', 'auto_liability', 'umbrella', 'workers_comp', 'professional', 'other');
create type certificate_status as enum ('processing', 'pending_review', 'approved', 'rejected');
create type certificate_source as enum ('portal', 'manual');
create type notification_kind  as enum (
  'upload_request',        -- GC asked sub for a COI
  'expiring_30',           -- policy expires in <= 30 days
  'expiring_7',            -- policy expires in <= 7 days
  'expired',               -- policy expired
  'certificate_received',  -- tells GC a new COI is waiting for review
  'certificate_rejected'   -- tells sub their COI was rejected, with reason
);

-- ---------- Helpers ----------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------- Organizations (the GC / property manager = the paying customer) ----------
create table public.organizations (
  id                          uuid primary key default gen_random_uuid(),
  name                        text not null,
  reply_to_email              text,                 -- replies to reminder emails go here
  stripe_customer_id          text unique,
  stripe_subscription_status  text,                 -- 'trialing' | 'active' | 'past_due' | 'canceled' ...
  trial_ends_at               timestamptz not null default (now() + interval '14 days'),
  created_at                  timestamptz not null default now()
);

create table public.org_members (
  org_id      uuid not null references public.organizations(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  role        member_role not null default 'member',
  created_at  timestamptz not null default now(),
  primary key (org_id, user_id)
);
create index org_members_user_idx on public.org_members(user_id);

-- Placed after org_members because a SQL-language function body is checked when the function is created.
create or replace function public.is_org_member(_org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.org_members
    where org_id = _org and user_id = auth.uid()
  );
$$;

-- ---------- Insurance requirements (what a sub must carry) ----------
create table public.requirement_templates (
  id                              uuid primary key default gen_random_uuid(),
  org_id                          uuid not null references public.organizations(id) on delete cascade,
  name                            text not null,
  is_default                      boolean not null default false,
  gl_each_occurrence_min          numeric(14,2),   -- null = GL not required
  gl_aggregate_min                numeric(14,2),
  auto_combined_single_min        numeric(14,2),   -- null = auto not required
  umbrella_each_occurrence_min    numeric(14,2),   -- null = umbrella not required
  workers_comp_required           boolean not null default false,
  additional_insured_required     boolean not null default false,
  waiver_of_subrogation_required  boolean not null default false,
  created_at                      timestamptz not null default now()
);
create unique index requirement_templates_one_default
  on public.requirement_templates(org_id) where is_default;

-- ---------- Subcontractors / vendors ----------
create table public.subcontractors (
  id                       uuid primary key default gen_random_uuid(),
  org_id                   uuid not null references public.organizations(id) on delete cascade,
  requirement_template_id  uuid references public.requirement_templates(id) on delete set null,
  company_name             text not null,
  trade                    text,
  contact_name             text,
  contact_email            text not null,
  contact_phone            text,
  notes                    text,
  archived_at              timestamptz,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now(),
  unique (id, org_id)      -- lets child tables enforce the same org on every row
);
create index subcontractors_org_active_idx on public.subcontractors(org_id) where archived_at is null;
create trigger subcontractors_updated_at before update on public.subcontractors
  for each row execute function public.set_updated_at();

-- ---------- Magic upload links (subs never get an account) ----------
-- Only the SHA-256 hash of the token is stored. The raw token exists only in the emailed URL.
create table public.upload_requests (
  id                uuid primary key default gen_random_uuid(),
  org_id            uuid not null,
  subcontractor_id  uuid not null,
  token_hash        text not null unique,
  expires_at        timestamptz not null,
  used_at           timestamptz,           -- set when the sub presses Submit
  revoked_at        timestamptz,           -- set when a newer link replaces this one
  created_by        uuid references auth.users(id) on delete set null,  -- null = sent by the reminder cron
  created_at        timestamptz not null default now(),
  foreign key (subcontractor_id, org_id) references public.subcontractors(id, org_id) on delete cascade
);
create index upload_requests_sub_idx on public.upload_requests(subcontractor_id);

-- ---------- Certificates (the uploaded files) ----------
create table public.certificates (
  id                 uuid primary key default gen_random_uuid(),
  org_id             uuid not null,
  subcontractor_id   uuid not null,
  upload_request_id  uuid references public.upload_requests(id) on delete set null,
  source             certificate_source not null,
  status             certificate_status not null default 'processing',
  file_path          text not null,        -- storage path: {org_id}/{subcontractor_id}/{uuid}.{ext}
  file_name          text,
  file_size_bytes    integer,
  mime_type          text,
  extracted_json     jsonb,                -- raw AI extraction, shown pre-filled on the review screen
  extraction_error   text,
  reviewed_by        uuid references auth.users(id) on delete set null,
  reviewed_at        timestamptz,
  rejection_reason   text,
  created_at         timestamptz not null default now(),
  foreign key (subcontractor_id, org_id) references public.subcontractors(id, org_id) on delete cascade
);
create index certificates_org_status_idx on public.certificates(org_id, status);
create index certificates_sub_idx on public.certificates(subcontractor_id, created_at desc);

-- ---------- Policies (rows written ONLY when a reviewer approves a certificate) ----------
create table public.policies (
  id                     uuid primary key default gen_random_uuid(),
  org_id                 uuid not null,
  subcontractor_id       uuid not null,
  certificate_id         uuid not null references public.certificates(id) on delete cascade,
  coverage_type          coverage_type not null,
  insurer_name           text,
  policy_number          text,
  effective_date         date,
  expiration_date        date not null,
  each_occurrence        numeric(14,2),
  aggregate              numeric(14,2),
  additional_insured     boolean,
  waiver_of_subrogation  boolean,
  created_at             timestamptz not null default now(),
  foreign key (subcontractor_id, org_id) references public.subcontractors(id, org_id) on delete cascade
);
create index policies_sub_idx on public.policies(subcontractor_id);
create index policies_expiration_idx on public.policies(expiration_date);

-- The policy now in force per sub and coverage type: the one from an approved certificate with the latest expiry.
create view public.current_policies with (security_invoker = true) as
select distinct on (p.subcontractor_id, p.coverage_type) p.*
from public.policies p
join public.certificates c on c.id = p.certificate_id and c.status = 'approved'
order by p.subcontractor_id, p.coverage_type, p.expiration_date desc;

-- ---------- Notification log (also stops the cron from sending duplicates) ----------
create table public.notifications (
  id                   uuid primary key default gen_random_uuid(),
  org_id               uuid not null,
  subcontractor_id     uuid not null,
  policy_id            uuid references public.policies(id) on delete cascade,
  kind                 notification_kind not null,
  recipient_email      text not null,
  provider_message_id  text,
  sent_at              timestamptz not null default now(),
  foreign key (subcontractor_id, org_id) references public.subcontractors(id, org_id) on delete cascade
);
create unique index notifications_once_per_policy_kind
  on public.notifications(policy_id, kind)
  where policy_id is not null and kind in ('expiring_30', 'expiring_7', 'expired');
create index notifications_sub_idx on public.notifications(subcontractor_id, sent_at desc);

-- ---------- Onboarding RPC: creates an org, makes the caller its owner, adds a default template ----------
create or replace function public.create_organization(_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare _org uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  insert into organizations(name) values (_name) returning id into _org;
  insert into org_members(org_id, user_id, role) values (_org, auth.uid(), 'owner');
  insert into requirement_templates(org_id, name, is_default, gl_each_occurrence_min, gl_aggregate_min, workers_comp_required)
    values (_org, 'Standard', true, 1000000, 2000000, true);
  return _org;
end $$;
revoke execute on function public.create_organization(text) from anon;

-- ---------- Row Level Security ----------
alter table public.organizations          enable row level security;
alter table public.org_members            enable row level security;
alter table public.requirement_templates  enable row level security;
alter table public.subcontractors         enable row level security;
alter table public.upload_requests        enable row level security;
alter table public.certificates           enable row level security;
alter table public.policies               enable row level security;
alter table public.notifications          enable row level security;

create policy "members read their org" on public.organizations
  for select to authenticated using (public.is_org_member(id));
create policy "owners/admins update their org" on public.organizations
  for update to authenticated using (
    exists (select 1 from public.org_members m
            where m.org_id = id and m.user_id = auth.uid() and m.role in ('owner', 'admin'))
  );

create policy "members see co-members" on public.org_members
  for select to authenticated using (public.is_org_member(org_id));

create policy "org access" on public.requirement_templates for all to authenticated
  using (public.is_org_member(org_id)) with check (public.is_org_member(org_id));
create policy "org access" on public.subcontractors for all to authenticated
  using (public.is_org_member(org_id)) with check (public.is_org_member(org_id));
create policy "org access" on public.upload_requests for all to authenticated
  using (public.is_org_member(org_id)) with check (public.is_org_member(org_id));
create policy "org access" on public.certificates for all to authenticated
  using (public.is_org_member(org_id)) with check (public.is_org_member(org_id));
create policy "org access" on public.policies for all to authenticated
  using (public.is_org_member(org_id)) with check (public.is_org_member(org_id));
create policy "org read" on public.notifications for select to authenticated
  using (public.is_org_member(org_id));
-- No anon policies anywhere: the public upload portal goes through server routes using the service role key.

-- ---------- Storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('certificates', 'certificates', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy "org members read certificate files" on storage.objects
  for select to authenticated
  using (bucket_id = 'certificates'
         and public.is_org_member(((storage.foldername(name))[1])::uuid));
-- Writes happen only server-side with the service role key.
