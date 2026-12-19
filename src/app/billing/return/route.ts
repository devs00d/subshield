import { redirect } from "next/navigation"

import { requireOrg } from "@/lib/auth"
import { syncSubscription } from "@/lib/stripe"

/**
 * Stripe sends users here after checkout or the billing portal. Syncing now
 * means they never land on a stale page because the webhook is still on its way.
 */
export async function GET() {
  const { org } = await requireOrg()
  if (org.stripe_customer_id) {
    try {
      await syncSubscription(org.stripe_customer_id)
    } catch (error) {
      console.error("Subscription sync failed:", error)
    }
  }
  redirect("/settings#billing")
}
