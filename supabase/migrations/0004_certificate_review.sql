-- 1. Newest approval wins when two policies share an expiration date.
--    Without this, a corrected certificate with the same dates as the one it
--    replaces might never take effect.
create or replace view public.current_policies with (security_invoker = true) as
select distinct on (p.subcontractor_id, p.coverage_type) p.*
from public.policies p
join public.certificates c on c.id = p.certificate_id and c.status = 'approved'
order by p.subcontractor_id, p.coverage_type, p.expiration_date desc, p.created_at desc;

-- 2. Approves a certificate and inserts its policies in one transaction, so a
--    failure never leaves half an approval, and two reviewers can't both approve.
--    Runs as the caller: Row Level Security still applies.
create or replace function public.approve_certificate(_certificate_id uuid, _policies jsonb)
returns void
language plpgsql security invoker set search_path = public as $$
declare _cert certificates;
begin
  if jsonb_typeof(_policies) is distinct from 'array' or jsonb_array_length(_policies) = 0 then
    raise exception 'at least one policy is required';
  end if;

  update certificates
     set status = 'approved', reviewed_by = auth.uid(), reviewed_at = now()
   where id = _certificate_id and status = 'pending_review'
  returning * into _cert;
  if not found then
    raise exception 'certificate is not waiting for review' using errcode = 'P0002';
  end if;

  insert into policies (
    org_id, subcontractor_id, certificate_id, coverage_type, insurer_name, policy_number,
    effective_date, expiration_date, each_occurrence, aggregate, additional_insured, waiver_of_subrogation
  )
  select _cert.org_id, _cert.subcontractor_id, _cert.id, p.coverage_type, p.insurer_name, p.policy_number,
         p.effective_date, p.expiration_date, p.each_occurrence, p.aggregate, p.additional_insured, p.waiver_of_subrogation
  from jsonb_to_recordset(_policies) as p(
    coverage_type coverage_type, insurer_name text, policy_number text,
    effective_date date, expiration_date date, each_occurrence numeric, aggregate numeric,
    additional_insured boolean, waiver_of_subrogation boolean
  );
end $$;

revoke execute on function public.approve_certificate(uuid, jsonb) from public, anon;
grant execute on function public.approve_certificate(uuid, jsonb) to authenticated;
