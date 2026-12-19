import type { Tables } from "@/lib/supabase/database.types"

type BillingFields = Pick<
  Tables<"organizations">,
  "trial_ends_at" | "stripe_subscription_status"
>

/** past_due keeps access while Stripe retries the payment. */
const PAID_STATUSES = ["active", "trialing", "past_due"]

export const READ_ONLY_MESSAGE =
  "Your account is read-only. Subscribe in Settings to make changes."

export const hasPaidStatus = (status: string | null) =>
  status !== null && PAID_STATUSES.includes(status)

export const isInTrial = (
  org: Pick<BillingFields, "trial_ends_at">,
  now = new Date()
) => new Date(org.trial_ends_at) > now

/** Local development without a Stripe key has no way to subscribe, so nothing is locked there. */
export const isBillingEnforced = () =>
  process.env.NODE_ENV === "production" ||
  Boolean(process.env.STRIPE_SECRET_KEY)

/** After the trial, an org without a subscription sends no requests or reminders and changes nothing. */
export const isReadOnly = (org: BillingFields, now = new Date()) =>
  isBillingEnforced() &&
  !hasPaidStatus(org.stripe_subscription_status) &&
  !isInTrial(org, now)

/** Best first. A customer can have an old canceled subscription next to a new one. */
const STATUS_ORDER = [...PAID_STATUSES, "unpaid", "paused", "incomplete"]

export function pickSubscriptionStatus(statuses: string[]) {
  return (
    STATUS_ORDER.find((status) => statuses.includes(status)) ??
    statuses[0] ??
    null
  )
}

/** Stripe only accepts trial ends at least 48 hours away. */
const MIN_STRIPE_TRIAL_MS = 49 * 60 * 60 * 1000

/** Subscribing early keeps the rest of the free trial. Unix seconds, or undefined to charge now. */
export function stripeTrialEnd(trialEndsAt: string, now = new Date()) {
  if (!isInTrial({ trial_ends_at: trialEndsAt }, now)) return undefined
  return Math.ceil(
    Math.max(
      new Date(trialEndsAt).getTime(),
      now.getTime() + MIN_STRIPE_TRIAL_MS
    ) / 1000
  )
}
