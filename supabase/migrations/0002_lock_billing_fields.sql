-- Stops org owners/admins from editing billing fields through the API.
--
-- RLS decides WHICH rows a user can update, not which columns, so the
-- "owners/admins update their org" policy also let them set
-- stripe_subscription_status and trial_ends_at on their own org.
-- Column privileges close that. The service role (Stripe webhook) is unaffected.
--
-- New columns on organizations are read-only for users until granted here.

revoke update on public.organizations from anon, authenticated;
grant update (name, reply_to_email) on public.organizations to authenticated;
