-- Newer Supabase projects do not grant API roles access to new tables, so
-- every query fails with "permission denied" until it is granted explicitly.
-- These grants only open the door: Row Level Security still decides which rows
-- a user sees. Each grant matches the policies in 0001. anon gets nothing.

grant select on
  public.organizations,
  public.org_members,
  public.notifications,
  public.current_policies
to authenticated;
-- Users can update only organizations.name and reply_to_email: see 0002.

grant select, insert, update, delete on
  public.requirement_templates,
  public.subcontractors,
  public.upload_requests,
  public.certificates,
  public.policies
to authenticated;

grant execute on function public.create_organization(text) to authenticated;
grant execute on function public.is_org_member(uuid) to authenticated, service_role;

-- Server-only code: upload portal, reminder cron, Stripe webhook.
grant select, insert, update, delete on all tables in schema public to service_role;
