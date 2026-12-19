import { formatDate, formatDateTime } from "@/lib/format"
import { COVERAGE_LABELS } from "@/lib/requirements"
import type { Enums } from "@/lib/supabase/database.types"
import { createClient } from "@/lib/supabase/server"

const LIMIT = 50

const TITLES: Record<Enums<"notification_kind">, string> = {
  upload_request: "Upload request",
  expiring_30: "30-day expiration reminder",
  expiring_7: "7-day expiration reminder",
  expired: "Expired policy notice",
  certificate_received: "Certificate ready to review",
  certificate_rejected: "Certificate rejected",
}

/** Emails about this sub, newest first. The caller has checked access to the sub. */
export async function ActivityTimeline({
  subId,
  orgId,
}: {
  subId: string
  orgId: string
}) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("notifications")
    .select(
      "id, kind, recipient_email, sent_at, policy:policies(coverage_type, expiration_date)"
    )
    .eq("subcontractor_id", subId)
    .eq("org_id", orgId)
    .order("sent_at", { ascending: false })
    .order("id")
    .limit(LIMIT)
  if (error) throw new Error(`Could not load activity: ${error.message}`)

  return (
    <section className="grid grid-cols-1 gap-3">
      <h2 className="font-medium">Activity</h2>
      {data.length === 0 ? (
        <p className="rounded-lg border py-8 text-center text-sm text-muted-foreground">
          No emails yet. Requests and reminders appear here.
        </p>
      ) : (
        <ol className="ml-1 grid gap-4 border-l pl-5 text-sm">
          {data.map((item) => (
            <li key={item.id} className="relative">
              <span
                aria-hidden
                className="absolute top-1.5 -left-6 size-2 rounded-full bg-muted-foreground"
              />
              <p className="font-medium">{TITLES[item.kind]}</p>
              {item.policy && (
                <p>
                  {COVERAGE_LABELS[item.policy.coverage_type]}, expiration date{" "}
                  {formatDate(item.policy.expiration_date)}
                </p>
              )}
              <p className="wrap-anywhere text-muted-foreground">
                <time dateTime={item.sent_at}>
                  {formatDateTime(item.sent_at)}
                </time>
                {" to "}
                {item.recipient_email}
              </p>
            </li>
          ))}
        </ol>
      )}
      {data.length === LIMIT && (
        <p className="text-sm text-muted-foreground">
          Showing the latest {LIMIT} emails.
        </p>
      )}
    </section>
  )
}
