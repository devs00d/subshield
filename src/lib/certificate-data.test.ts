import { describe, expect, it } from "vitest"

import { namesRoughlyMatch, policySchema } from "@/lib/certificate-data"

describe("namesRoughlyMatch", () => {
  it.each([
    ["Ace Plumbing, Inc.", "ACE PLUMBING"],
    ["Ace Plumbing & Heating LLC", "Ace Plumbing and Heating"],
    ["Smith Holdings dba Ace Plumbing", "Ace Plumbing"],
    ["Ace Plumbing", "Ace Plumbling"],
    ["AcePlumbing", "Ace Plumbing Co."],
    ["José's Roofing", "Joses Roofing"],
  ])("%s matches %s", (a, b) => {
    expect(namesRoughlyMatch(a, b)).toBe(true)
  })

  it.each([
    ["Ace Plumbing", "Bolt Roofing"],
    ["Zed Electric", "Ace Electric"],
    ["Inc", "Ace Plumbing"],
  ])("%s does not match %s", (a, b) => {
    expect(namesRoughlyMatch(a, b)).toBe(false)
  })
})

describe("policySchema", () => {
  const policy = {
    coverage_type: "general_liability",
    insurer_name: " ",
    policy_number: "GL-1",
    effective_date: "2026-01-01",
    expiration_date: "2027-01-01",
    each_occurrence: 1_000_000,
    aggregate: null,
    additional_insured: null,
    waiver_of_subrogation: true,
  }

  it("accepts a valid policy and stores blanks as null", () => {
    expect(policySchema.parse(policy).insurer_name).toBeNull()
  })

  it.each([
    ["no expiration", { expiration_date: "" }],
    ["an impossible date", { expiration_date: "2027-02-30" }],
    ["dates in the wrong order", { expiration_date: "2025-12-31" }],
    ["an unreadable amount", { each_occurrence: NaN }],
    ["a negative amount", { aggregate: -1 }],
  ])("rejects %s", (_, change) => {
    expect(policySchema.safeParse({ ...policy, ...change }).success).toBe(false)
  })
})
