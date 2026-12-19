"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { CertificateRejectedEmail } from "@/emails/certificate-rejected"
import { requireOrg } from "@/lib/auth"
import { READ_ONLY_MESSAGE } from "@/lib/billing"
import { policiesSchema, type PolicyInput } from "@/lib/certificate-data"
import { listReviewQueue } from "@/lib/data"
import { isEmailConfigured, sendEmail } from "@/lib/email"
import { processCertificate } from "@/lib/extraction"
import { isStuck } from "@/lib/extraction-status"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"
import { createUploadRequest } from "@/lib/upload-links"

/** `notice` is something the reviewer should read before moving on to `next`. */
export type ReviewResult = { error: string } | { next: string; notice?: string }

const FAILED = "We could not save this. Try again in a moment."
const ALREADY_REVIEWED =
  "Someone already reviewed this certificate. Reload the page to see the result."

async function getCertificate(id: unknown, orgId: string) {
  const certificateId = z.guid().safeParse(id)
  if (!certificateId.success) return null

  const supabase = await createClient()
  const { data, error } = await supabase
    .from("certificates")
    .select(
      `id, created_at, status,
       sub:subcontractors!inner(
         id, company_name, contact_email, archived_at,
         org:organizations!inner(reply_to_email)
       )`
    )
    .eq("id", certificateId.data)
    .eq("org_id", orgId)
    .maybeSingle()
  if (error) throw new Error(`Could not load certificate: ${error.message}`)
  return data
}

/** The next certificate after this one, or the oldest one left, or the empty queue. */
async function nextInQueue(orgId: string, createdAt: string) {
  const queue = await listReviewQueue(orgId)
  const next = queue.find((item) => item.created_at >= createdAt) ?? queue[0]
  return next ? `/review/${next.id}` : "/review"
}

export async function approveCertificate(
  id: string,
  policies: PolicyInput[]
): Promise<ReviewResult> {
  const { org, readOnly } = await requireOrg()
  if (readOnly) return { error: READ_ONLY_MESSAGE }
  const parsed = policiesSchema.safeParse(policies)
  if (!parsed.success) return { error: "Fix the highlighted fields first." }

  const certificate = await getCertificate(id, org.id)
  if (certificate?.status !== "pending_review") {
    return { error: ALREADY_REVIEWED }
  }

  const supabase = await createClient()
  const { error } = await supabase.rpc("approve_certificate", {
    _certificate_id: certificate.id,
    _policies: parsed.data,
  })
  if (error) {
    if (error.code === "P0002") return { error: ALREADY_REVIEWED }
    console.error("Approval failed:", error.code, error.message)
    return {
      error:
        error.code === "PGRST202"
          ? "The database is missing migration 0004_certificate_review.sql."
          : FAILED,
    }
  }

  revalidatePath("/", "layout")
  return { next: await nextInQueue(org.id, certificate.created_at) }
}

const reasonSchema = z
  .string()
  .trim()
  .min(1, "Enter a reason.")
  .max(1000, "Use 1,000 characters or fewer.")

export async function rejectCertificate(
  id: string,
  reason: string
): Promise<ReviewResult> {
  const { user, org, readOnly } = await requireOrg()
  if (readOnly) return { error: READ_ONLY_MESSAGE }
  const parsed = reasonSchema.safeParse(reason)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const certificate = await getCertificate(id, org.id)
  if (!certificate) return { error: ALREADY_REVIEWED }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from("certificates")
    .update({
      status: "rejected",
      rejection_reason: parsed.data,
      reviewed_by: user.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", certificate.id)
    .eq("org_id", org.id)
    .eq("status", "pending_review")
    .select("id")
  if (error) {
    console.error("Rejection failed:", error.code, error.message)
    return { error: FAILED }
  }
  if (data.length === 0) return { error: ALREADY_REVIEWED }

  const notice = await emailRejection(
    certificate.sub,
    org,
    user.id,
    parsed.data
  )
  // No revalidatePath here: it would re-render the page as "rejected" and
  // remove the dialog before the notice is read. The form refreshes instead.
  return {
    next: await nextInQueue(org.id, certificate.created_at),
    notice,
  }
}

/** The rejection is saved by now, so problems here become a notice, not an error. */
async function emailRejection(
  sub: NonNullable<Awaited<ReturnType<typeof getCertificate>>>["sub"],
  org: { id: string; name: string },
  userId: string,
  reason: string
) {
  if (sub.archived_at) {
    return `${sub.company_name} is archived, so no email was sent.`
  }
  try {
    const url = await createUploadRequest(sub.id, userId)
    const messageId = await sendEmail({
      to: sub.contact_email,
      subject: `${org.name} needs a corrected certificate of insurance`,
      replyTo: sub.org.reply_to_email,
      devLink: url,
      react: CertificateRejectedEmail({
        orgName: org.name,
        companyName: sub.company_name,
        reason,
        url,
      }),
    })
    const { error } = await createAdminClient().from("notifications").insert({
      org_id: org.id,
      subcontractor_id: sub.id,
      kind: "certificate_rejected",
      recipient_email: sub.contact_email,
      provider_message_id: messageId,
    })
    if (error) console.error("Notification log failed:", error.message)
  } catch (error) {
    console.error("Rejection email failed:", error)
    return `The email to ${sub.contact_email} could not be sent. Send a new upload request from their page.`
  }
  return isEmailConfigured()
    ? undefined
    : "Email is not set up. The new upload link was printed in the server console."
}

/** Re-reads a certificate whose background extraction died, such as during a restart. */
export async function retryExtraction(
  id: string
): Promise<{ error?: string }> {
  const { org, readOnly } = await requireOrg()
  if (readOnly) return { error: READ_ONLY_MESSAGE }
  const certificate = await getCertificate(id, org.id)
  if (
    certificate?.status === "processing" &&
    isStuck(certificate.created_at)
  ) {
    await processCertificate(certificate.id)
  }
  revalidatePath("/", "layout")
  return {}
}
