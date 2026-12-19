import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  isReadOnly,
  pickSubscriptionStatus,
  stripeTrialEnd,
} from "@/lib/billing"

const NOW = new Date("2026-06-15T12:00:00Z")
const org = (stripe_subscription_status: string | null, trial_ends_at: string) => ({
  stripe_subscription_status,
  trial_ends_at,
})
const PAST = "2026-06-15T11:59:59Z"
const FUTURE = "2026-06-15T12:00:01Z"

beforeEach(() => vi.stubEnv("STRIPE_SECRET_KEY", "sk_test"))
afterEach(() => vi.unstubAllEnvs())

describe("isReadOnly", () => {
  it.each([
    [null, FUTURE, false],
    [null, PAST, true],
    ["active", PAST, false],
    ["trialing", PAST, false],
    ["past_due", PAST, false],
    ["canceled", PAST, true],
    ["unpaid", PAST, true],
    ["incomplete", PAST, true],
    ["canceled", FUTURE, false],
  ])("status %s with trial end %s is %s", (status, trialEnd, expected) => {
    expect(isReadOnly(org(status, trialEnd), NOW)).toBe(expected)
  })

  it("never locks local development without a Stripe key", () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "")
    expect(isReadOnly(org(null, PAST), NOW)).toBe(false)
  })

  it("still locks production without a Stripe key", () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "")
    vi.stubEnv("NODE_ENV", "production")
    expect(isReadOnly(org(null, PAST), NOW)).toBe(true)
  })
})

it.each([
  [[], null],
  [["canceled"], "canceled"],
  [["canceled", "active"], "active"],
  [["past_due", "canceled"], "past_due"],
])("picks the best of %j", (statuses, expected) => {
  expect(pickSubscriptionStatus(statuses)).toBe(expected)
})

describe("stripeTrialEnd", () => {
  const seconds = (iso: string) => Date.parse(iso) / 1000

  it("keeps the rest of the trial", () => {
    expect(stripeTrialEnd("2026-06-25T12:00:00Z", NOW)).toBe(
      seconds("2026-06-25T12:00:00Z")
    )
  })
  it("extends a nearly finished trial to Stripe's minimum", () => {
    expect(stripeTrialEnd(FUTURE, NOW)).toBe(seconds("2026-06-17T13:00:00Z"))
  })
  it("charges right away after the trial", () => {
    expect(stripeTrialEnd(PAST, NOW)).toBeUndefined()
  })
})
