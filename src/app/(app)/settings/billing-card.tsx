import { BillingButton } from "@/app/(app)/settings/billing-button"
import { Card, CardContent } from "@/components/ui/card"
import { hasPaidStatus, isBillingEnforced, isInTrial } from "@/lib/billing"
import { formatTimestamp } from "@/lib/format"
import { isBillingConfigured } from "@/lib/stripe"
import type { Tables } from "@/lib/supabase/database.types"

function describeBilling(
  org: Pick<
    Tables<"organizations">,
    "trial_ends_at" | "stripe_subscription_status"
  >
) {
  if (org.stripe_subscription_status === "past_due") {
    return "Your last payment failed. Update your payment method to keep your subscription."
  }
  if (org.stripe_subscription_status === "trialing") {
    return "You are subscribed. Your first payment is due when the trial ends."
  }
  if (hasPaidStatus(org.stripe_subscription_status)) {
    return "Your subscription is active."
  }
  if (isInTrial(org)) {
    return `Your free trial ends on ${formatTimestamp(org.trial_ends_at)}. Subscribe now and you keep the rest of it.`
  }
  return org.stripe_subscription_status
    ? "Your subscription is not active."
    : "Your free trial has ended."
}

export function BillingCard({
  org,
  canManage,
}: {
  org: Parameters<typeof describeBilling>[0] & {
    stripe_customer_id: string | null
  }
  canManage: boolean
}) {
  // Anything but a finished subscription is fixed in the portal, not by buying a second one.
  const status = org.stripe_subscription_status
  const manage =
    status !== null && !["canceled", "incomplete_expired"].includes(status)

  return (
    <Card>
      <CardContent className="grid gap-4">
        <p>{describeBilling(org)}</p>
        {!isBillingConfigured() ? (
          <p className="text-muted-foreground">
            Billing is not set up yet.
            {!isBillingEnforced() &&
              " Nothing is locked after the trial while STRIPE_SECRET_KEY is empty in development."}
          </p>
        ) : canManage ? (
          <BillingButton manage={manage} />
        ) : (
          <p className="text-muted-foreground">
            Ask an owner or admin of your company to manage billing.
          </p>
        )}
      </CardContent>
    </Card>
  )
}
