"use server"

import { redirect } from "next/navigation"

import { requireOrg } from "@/lib/auth"
import { stripeTrialEnd } from "@/lib/billing"
import { appUrl } from "@/lib/env"
import { getStripe, isBillingConfigured } from "@/lib/stripe"
import { createAdminClient } from "@/lib/supabase/admin"

export type BillingState = { error?: string }

type Org = Awaited<ReturnType<typeof requireOrg>>["org"]

const FAILED = "We could not open billing. Try again in a moment."

const returnUrl = () => `${appUrl()}/billing/return`

async function getOrCreateCustomer(org: Org) {
  if (org.stripe_customer_id) return org.stripe_customer_id

  const customer = await getStripe().customers.create(
    { name: org.name, metadata: { org_id: org.id } },
    // Two clicks at once get the same customer back.
    { idempotencyKey: `org-customer-${org.id}` }
  )
  const { error } = await createAdminClient()
    .from("organizations")
    .update({ stripe_customer_id: customer.id })
    .eq("id", org.id)
  if (error) throw new Error(`Could not save customer: ${error.message}`)
  return customer.id
}

async function portalUrl(customer: string) {
  const session = await getStripe().billingPortal.sessions.create({
    customer,
    return_url: returnUrl(),
  })
  return session.url
}

async function checkoutUrl(org: Org) {
  const stripe = getStripe()
  const customer = await getOrCreateCustomer(org)

  // Asks Stripe, not our copy, so nobody ends up paying for two subscriptions.
  const subscriptions = await stripe.subscriptions.list({ customer, limit: 100 })
  if (subscriptions.data.some((s) => s.status !== "incomplete_expired")) {
    return portalUrl(customer)
  }
  const open = await stripe.checkout.sessions.list({ customer, status: "open" })
  for (const session of open.data) {
    await stripe.checkout.sessions.expire(session.id)
  }

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer,
    client_reference_id: org.id,
    line_items: [{ price: process.env.STRIPE_PRICE_ID, quantity: 1 }],
    subscription_data: {
      metadata: { org_id: org.id },
      trial_end: stripeTrialEnd(org.trial_ends_at),
    },
    success_url: returnUrl(),
    cancel_url: `${appUrl()}/settings#billing`,
  })
  if (!session.url) throw new Error("Stripe returned no checkout URL")
  return session.url
}

/** Works in read-only mode, since it is the way out of it. */
async function openBilling(getUrl: (org: Org) => Promise<string>) {
  const { org, canManage } = await requireOrg()
  if (!canManage) return { error: "Only owners and admins can manage billing." }
  if (!isBillingConfigured()) return { error: "Billing is not set up yet." }

  let url: string
  try {
    url = await getUrl(org)
  } catch (error) {
    console.error("Billing failed:", error)
    return { error: FAILED }
  }
  redirect(url)
}

export async function startCheckout(): Promise<BillingState> {
  return openBilling(checkoutUrl)
}

export async function openBillingPortal(): Promise<BillingState> {
  return openBilling(async (org) => {
    if (!org.stripe_customer_id) return checkoutUrl(org)
    return portalUrl(org.stripe_customer_id)
  })
}
