import "server-only"

import Stripe from "stripe"

import { pickSubscriptionStatus } from "@/lib/billing"
import { createAdminClient } from "@/lib/supabase/admin"

/** False in local development without Stripe keys. The app works without it. */
export const isBillingConfigured = () =>
  Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_ID)

export function getStripe() {
  const apiKey = process.env.STRIPE_SECRET_KEY
  if (!apiKey) {
    throw new Error("Missing environment variable: STRIPE_SECRET_KEY")
  }
  return new Stripe(apiKey)
}

/**
 * Copies the customer's subscription status from Stripe to their org. Reads the
 * current state instead of trusting an event, because webhooks can arrive late
 * or out of order.
 */
export async function syncSubscription(customerId: string) {
  const subscriptions = await getStripe().subscriptions.list({
    customer: customerId,
    status: "all",
    limit: 100,
  })
  // Users cannot write billing fields (migration 0002), so this needs the service role.
  const { error } = await createAdminClient()
    .from("organizations")
    .update({
      stripe_subscription_status: pickSubscriptionStatus(
        subscriptions.data.map((subscription) => subscription.status)
      ),
    })
    .eq("stripe_customer_id", customerId)
  if (error) throw new Error(`Could not save subscription: ${error.message}`)
}
