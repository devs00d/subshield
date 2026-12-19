import type Stripe from "stripe"

import { getStripe, syncSubscription } from "@/lib/stripe"

/** Keeps each org's subscription status up to date. The signature is the only credential. */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!process.env.STRIPE_SECRET_KEY || !secret) {
    return Response.json({ error: "Billing is not set up" }, { status: 503 })
  }

  let event: Stripe.Event
  try {
    event = getStripe().webhooks.constructEvent(
      await request.text(),
      request.headers.get("stripe-signature") ?? "",
      secret
    )
  } catch {
    return Response.json({ error: "Invalid signature" }, { status: 400 })
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
      case "customer.subscription.paused":
      case "customer.subscription.resumed": {
        const { customer } = event.data.object
        const id = typeof customer === "string" ? customer : customer?.id
        if (id) await syncSubscription(id)
      }
    }
    return Response.json({ received: true })
  } catch (error) {
    // Stripe retries anything that is not a 2xx.
    console.error(`Stripe event ${event.id} failed:`, error)
    return Response.json({ error: "Could not process event" }, { status: 500 })
  }
}
