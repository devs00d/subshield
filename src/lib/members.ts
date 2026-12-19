import "server-only"

import { createAdminClient } from "@/lib/supabase/admin"

/** Emails by user id. Only the service role can read auth users. */
export async function getUserEmails(userIds: string[]) {
  const admin = createAdminClient()
  const emails = new Map<string, string>()
  await Promise.all(
    [...new Set(userIds)].map(async (id) => {
      const { data, error } = await admin.auth.admin.getUserById(id)
      if (error) console.error("Could not load user:", error.message)
      else if (data.user.email) emails.set(id, data.user.email)
    })
  )
  return emails
}

export async function getMemberEmails(orgId: string) {
  const { data, error } = await createAdminClient()
    .from("org_members")
    .select("user_id")
    .eq("org_id", orgId)
  if (error) throw new Error(`Could not load members: ${error.message}`)
  return [...(await getUserEmails(data.map((m) => m.user_id))).values()]
}
