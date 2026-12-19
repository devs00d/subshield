"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { UploadRequestEmail } from "@/emails/upload-request"
import { requireOrg } from "@/lib/auth"
import { READ_ONLY_MESSAGE } from "@/lib/billing"
import { listTemplates } from "@/lib/data"
import { isEmailConfigured, sendEmail } from "@/lib/email"
import { describeRequirements, pickTemplate } from "@/lib/requirements"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"
import { createUploadRequest } from "@/lib/upload-links"

export type RequestResult = { error: string } | { message: string }

/** Loads the sub with the user's session, so RLS and the org filter both apply. */
async function getActiveSub(id: unknown, orgId: string) {
  const subId = z.guid().safeParse(id)
  if (!subId.success) return null

  const supabase = await createClient()
  const { data, error } = await supabase
    .from("subcontractors")
    .select(
      "id, company_name, contact_email, requirement_template_id, org:organizations!inner(reply_to_email)"
    )
    .eq("id", subId.data)
    .eq("org_id", orgId)
    .is("archived_at", null)
    .maybeSingle()
  if (error) throw new Error(`Could not load sub: ${error.message}`)
  return data
}

const NOT_ACTIVE = "This subcontractor is archived or no longer exists."

/** Emails the sub a fresh upload link. Earlier unused links stop working. */
export async function sendUploadRequest(id: string): Promise<RequestResult> {
  const { user, org, readOnly } = await requireOrg()
  if (readOnly) return { error: READ_ONLY_MESSAGE }
  const sub = await getActiveSub(id, org.id)
  if (!sub) return { error: NOT_ACTIVE }

  let messageId: string | null
  try {
    const template = pickTemplate(
      await listTemplates(org.id),
      sub.requirement_template_id
    )
    const url = await createUploadRequest(sub.id, user.id)
    messageId = await sendEmail({
      to: sub.contact_email,
      subject: `Upload your certificate of insurance for ${org.name}`,
      replyTo: sub.org.reply_to_email,
      devLink: url,
      react: UploadRequestEmail({
        orgName: org.name,
        companyName: sub.company_name,
        requirements: template ? describeRequirements(template, org.name) : [],
        url,
      }),
    })
  } catch (error) {
    console.error("Upload request failed:", error)
    return { error: "The request could not be sent. Try again in a moment." }
  }

  // The email is out, so a logging problem must not look like a failed send.
  const { error } = await createAdminClient().from("notifications").insert({
    org_id: org.id,
    subcontractor_id: sub.id,
    kind: "upload_request",
    recipient_email: sub.contact_email,
    provider_message_id: messageId,
  })
  if (error) console.error("Notification log failed:", error.message)

  revalidatePath("/dashboard")
  revalidatePath(`/subs/${sub.id}`)
  return {
    message: isEmailConfigured()
      ? `Request sent to ${sub.contact_email}.`
      : "Email is not set up. The link was printed in the server console.",
  }
}

/** Creates a link to share by hand. Earlier unused links stop working. */
export async function createUploadLink(
  id: string
): Promise<{ error: string } | { url: string }> {
  const { user, org, readOnly } = await requireOrg()
  if (readOnly) return { error: READ_ONLY_MESSAGE }
  const sub = await getActiveSub(id, org.id)
  if (!sub) return { error: NOT_ACTIVE }

  try {
    return { url: await createUploadRequest(sub.id, user.id) }
  } catch (error) {
    console.error("Upload link failed:", error)
    return { error: "The link could not be created. Try again in a moment." }
  }
}
