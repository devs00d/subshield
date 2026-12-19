import "server-only"

import { redirect } from "next/navigation"
import { cache } from "react"

import { isReadOnly } from "@/lib/billing"
import { createClient } from "@/lib/supabase/server"

/** The signed-in user, verified with the Auth server. Redirects to /login if there is none. */
export const requireUser = cache(async () => {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")
  return user
})

/** The user's organization and role, or null if they have not onboarded yet. */
export const getMembership = cache(async () => {
  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("org_members")
    .select(
      `role, org:organizations!inner(
         id, name, reply_to_email, trial_ends_at,
         stripe_customer_id, stripe_subscription_status
       )`
    )
    .eq("user_id", user.id)
    .order("created_at")
    .limit(1)
    .maybeSingle()
  // Throw rather than return null, or a database hiccup would send members to onboarding.
  if (error) throw new Error(`Could not load membership: ${error.message}`)
  return data
})

/**
 * Call at the top of every org-side page and server action. Re-checks the
 * session and membership so RLS is not the only defence. Actions that change
 * data must also stop when `readOnly` is true.
 */
export async function requireOrg() {
  const user = await requireUser()
  const membership = await getMembership()
  if (!membership) redirect("/onboarding")
  const { org, role } = membership
  return {
    user,
    org,
    readOnly: isReadOnly(org),
    /** Company details and billing are for owners and admins. */
    canManage: role !== "member",
  }
}
