import Stripe from "stripe"
import { afterEach, beforeEach, expect, it, vi } from "vitest"

import { POST } from "@/app/api/stripe/webhook/route"

const SECRET = "whsec_test"
const sync = vi.hoisted(() => vi.fn())

vi.mock("@/lib/stripe", () => ({
  getStripe: () => new Stripe("sk_test"),
  syncSubscription: sync,
}))

beforeEach(() => {
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test")
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", SECRET)
  vi.spyOn(console, "error").mockImplementation(() => {})
  sync.mockReset()
})
afterEach(() => vi.unstubAllEnvs())

function send(type: string, secret = SECRET) {
  const payload = JSON.stringify({
    id: "evt_1",
    object: "event",
    type,
    data: { object: { customer: "cus_1" } },
  })
  const signature = new Stripe("sk_test").webhooks.generateTestHeaderString({
    payload,
    secret,
  })
  return POST(
    new Request("http://localhost", {
      method: "POST",
      body: payload,
      headers: { "stripe-signature": signature },
    })
  )
}

it("syncs the customer of a signed event", async () => {
  expect((await send("customer.subscription.updated")).status).toBe(200)
  expect(sync).toHaveBeenCalledWith("cus_1")
})

it("rejects a wrong signature", async () => {
  const response = await send("customer.subscription.updated", "whsec_other")
  expect(response.status).toBe(400)
  expect(sync).not.toHaveBeenCalled()
})

it("ignores other events", async () => {
  expect((await send("invoice.created")).status).toBe(200)
  expect(sync).not.toHaveBeenCalled()
})

it("asks Stripe to retry when saving fails", async () => {
  sync.mockRejectedValue(new Error("down"))
  expect((await send("customer.subscription.deleted")).status).toBe(500)
})

it("answers 503 while billing is not set up", async () => {
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", "")
  expect((await send("customer.subscription.updated")).status).toBe(503)
})
