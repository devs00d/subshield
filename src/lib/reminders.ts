import "server-only"

import { ExpirationReminderEmail } from "@/emails/expiration-reminder"
import { ReminderDigestEmail } from "@/emails/reminder-digest"
import { isReadOnly } from "@/lib/billing"
import { daysBetween, EXPIRING_DAYS } from "@/lib/compliance"
import { assertEmailReady, sendEmail } from "@/lib/email"
import { appUrl } from "@/lib/env"
import { formatDate, todayIso } from "@/lib/format"
import { getMemberEmails } from "@/lib/members"
import { COVERAGE_LABELS } from "@/lib/requirements"
import { createAdminClient } from "@/lib/supabase/admin"
import type { Enums } from "@/lib/supabase/database.types"
import { createUploadRequest } from "@/lib/upload-links"

const PAGE_SIZE = 1000
const FINAL_NOTICE_DAYS = 7
const REMINDER_KINDS = ["expiring_30", "expiring_7", "expired"] as const
const UNIQUE_VIOLATION = "23505"

type ReminderKind = (typeof REMINDER_KINDS)[number]
type Reminder = {
  policyId: string
  kind: ReminderKind
  coverage: Enums<"coverage_type">
  expirationDate: string
}
type DigestEntry = { companyName: string; lines: string[] }

/** The most urgent reminder that applies, or null. Dates are "YYYY-MM-DD". */
export function reminderKind(
  expirationDate: string,
  today: string
): ReminderKind | null {
  const days = daysBetween(today, expirationDate)
  if (days < 0) return "expired"
  if (days <= FINAL_NOTICE_DAYS) return "expiring_7"
  if (days <= EXPIRING_DAYS) return "expiring_30"
  return null
}

const policyName = (coverage: Enums<"coverage_type">) =>
  `${coverage === "other" ? "insurance" : COVERAGE_LABELS[coverage]} policy`

const expiry = ({ kind, expirationDate }: Reminder) =>
  `${kind === "expired" ? "expired" : "expires"} on ${formatDate(expirationDate)}`

/** Active subs with policies that expire within 30 days or already have. */
async function loadExpiringSubs(today: string) {
  const admin = createAdminClient()
  const cutoff = new Date(Date.parse(today) + EXPIRING_DAYS * 86_400_000)
    .toISOString()
    .slice(0, 10)
  const fetchPage = (from: number) =>
    admin
      .from("subcontractors")
      .select(
        `id, org_id, company_name, contact_email,
         org:organizations!inner(
           name, reply_to_email, trial_ends_at, stripe_subscription_status
         ),
         current_policies!inner(id, coverage_type, expiration_date),
         notifications(policy_id, kind)`
      )
      .is("archived_at", null)
      .lte("current_policies.expiration_date", cutoff)
      .in("notifications.kind", [...REMINDER_KINDS])
      .order("org_id")
      .order("id")
      .range(from, from + PAGE_SIZE - 1)

  const subs = []
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await fetchPage(from)
    if (error) throw new Error(`Could not load policies: ${error.message}`)
    subs.push(...data)
    if (data.length < PAGE_SIZE) return subs
  }
}

type ExpiringSub = Awaited<ReturnType<typeof loadExpiringSubs>>[number]

/** Skips what the log shows as sent. The unique index in `claim` is the real guard. */
function dueReminders(sub: ExpiringSub, today: string) {
  return sub.current_policies.flatMap((policy): Reminder[] => {
    const { id, coverage_type, expiration_date } = policy
    if (!id || !coverage_type || !expiration_date) return []
    const kind = reminderKind(expiration_date, today)
    const alreadySent = sub.notifications.some(
      (sent) => sent.policy_id === id && sent.kind === kind
    )
    if (!kind || alreadySent) return []
    return [
      {
        policyId: id,
        kind,
        coverage: coverage_type,
        expirationDate: expiration_date,
      },
    ]
  })
}

/**
 * Logs the reminder before it is sent. Returns the log id, or null if another
 * run already logged it. The unique index is partial, which the API's
 * "on conflict" cannot target, so a conflict shows up as an error code.
 */
async function claim(sub: ExpiringSub, reminder: Reminder) {
  const { data, error } = await createAdminClient()
    .from("notifications")
    .insert({
      org_id: sub.org_id,
      subcontractor_id: sub.id,
      policy_id: reminder.policyId,
      kind: reminder.kind,
      recipient_email: sub.contact_email,
    })
    .select("id")
    .single()
  if (error?.code === UNIQUE_VIOLATION) return null
  if (error) throw new Error(`Could not log reminder: ${error.message}`)
  return data.id
}

/**
 * Sends one email covering every due policy of the sub, because each new
 * upload link revokes the one before it. Returns the reminders it sent. On
 * failure the log entries are removed, so the next run tries again.
 */
async function remindSub(sub: ExpiringSub, today: string) {
  const admin = createAdminClient()
  const claimedIds: string[] = []
  const reminders: Reminder[] = []
  let messageId: string | null

  try {
    for (const reminder of dueReminders(sub, today)) {
      const id = await claim(sub, reminder)
      if (!id) continue
      claimedIds.push(id)
      reminders.push(reminder)
    }
    if (reminders.length === 0) return []

    const lines = reminders.map(
      (reminder) => `Your ${policyName(reminder.coverage)} ${expiry(reminder)}`
    )
    const url = await createUploadRequest(sub.id, null)
    messageId = await sendEmail({
      to: sub.contact_email,
      subject:
        lines.length === 1
          ? lines[0]
          : `${lines.length} of your insurance policies need renewing`,
      replyTo: sub.org.reply_to_email,
      devLink: url,
      react: ExpirationReminderEmail({
        orgName: sub.org.name,
        companyName: sub.company_name,
        lines: lines.map((line) => `${line}.`),
        url,
      }),
    })
  } catch (error) {
    if (claimedIds.length > 0) {
      const { error: releaseError } = await admin
        .from("notifications")
        .delete()
        .in("id", claimedIds)
      if (releaseError) {
        console.error("Reminder release failed:", releaseError.message)
      }
    }
    throw error
  }

  // The email is out, so a logging problem must not cause a second one.
  if (messageId) {
    const { error } = await admin
      .from("notifications")
      .update({ provider_message_id: messageId })
      .in("id", claimedIds)
    if (error) console.error("Notification log failed:", error.message)
  }
  return reminders
}

/** One summary per member. Returns how many could not be sent. */
async function sendDigest(orgId: string, subs: DigestEntry[]) {
  const url = `${appUrl()}/dashboard`
  let failed = 0
  for (const email of await getMemberEmails(orgId)) {
    try {
      await sendEmail({
        to: email,
        subject:
          subs.length === 1
            ? `${subs[0].companyName} has expiring or expired insurance`
            : `${subs.length} subcontractors have expiring or expired insurance`,
        replyTo: null,
        devLink: url,
        react: ReminderDigestEmail({ subs, url }),
      })
    } catch (error) {
      failed++
      console.error("Digest email failed:", error)
    }
  }
  return failed
}

/**
 * Sends every reminder that is due, then one digest per affected org. Safe to
 * run again at any time. Subs not reached before `deadline` (epoch ms) wait for
 * the next run, so the job is not killed between logging and sending.
 */
export async function runReminders(deadline: number) {
  // Checked first: creating a link that cannot be emailed would only revoke a working one.
  assertEmailReady()
  appUrl()

  const today = todayIso()
  const byOrg = new Map<string, ExpiringSub[]>()
  for (const sub of await loadExpiringSubs(today)) {
    if (isReadOnly(sub.org)) continue
    const subs = byOrg.get(sub.org_id)
    if (subs) subs.push(sub)
    else byOrg.set(sub.org_id, [sub])
  }

  const summary = { emailed: 0, failed: 0, digestsFailed: 0, postponed: 0 }
  for (const [orgId, subs] of byOrg) {
    const reminded: DigestEntry[] = []
    for (const sub of subs) {
      if (Date.now() > deadline) {
        summary.postponed++
        continue
      }
      try {
        const reminders = await remindSub(sub, today)
        if (reminders.length === 0) continue
        summary.emailed++
        reminded.push({
          companyName: sub.company_name,
          lines: reminders.map(
            (reminder) =>
              `${COVERAGE_LABELS[reminder.coverage]} ${expiry(reminder)}`
          ),
        })
      } catch (error) {
        summary.failed++
        console.error(`Reminder for sub ${sub.id} failed:`, error)
      }
    }
    if (reminded.length === 0) continue
    try {
      summary.digestsFailed += await sendDigest(orgId, reminded)
    } catch (error) {
      summary.digestsFailed++
      console.error(`Digest for org ${orgId} failed:`, error)
    }
  }
  return summary
}
