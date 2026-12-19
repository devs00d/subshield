-- Switches the org's default requirement template in one transaction. Only one
-- default is allowed, so the old one must be cleared first. Done as two separate
-- requests, a failure in between would leave the org with no default, and subs
-- that rely on it would look compliant.
-- Runs as the caller: Row Level Security still applies.
create or replace function public.set_default_template(_template_id uuid)
returns void
language plpgsql security invoker set search_path = public as $$
declare _org uuid;
begin
  select org_id into _org from requirement_templates where id = _template_id;
  if not found then
    raise exception 'template not found' using errcode = 'P0002';
  end if;

  update requirement_templates set is_default = false
   where org_id = _org and is_default and id <> _template_id;
  update requirement_templates set is_default = true
   where id = _template_id;
  -- Deleted by someone else in the meantime: undo, so the old default stays.
  if not found then
    raise exception 'template not found' using errcode = 'P0002';
  end if;
end $$;

revoke execute on function public.set_default_template(uuid) from public, anon;
grant execute on function public.set_default_template(uuid) to authenticated;
