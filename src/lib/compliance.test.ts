import { describe, expect, it } from "vitest"

import {
  computeCompliance,
  mergePolicies,
  type CoveragePolicy,
} from "@/lib/compliance"
import type { Tables } from "@/lib/supabase/database.types"

const TODAY = "2026-06-15"

const template: Tables<"requirement_templates"> = {
  id: "t",
  org_id: "o",
  name: "Standard",
  is_default: true,
  gl_each_occurrence_min: 1_000_000,
  gl_aggregate_min: 2_000_000,
  auto_combined_single_min: null,
  umbrella_each_occurrence_min: null,
  workers_comp_required: true,
  additional_insured_required: false,
  waiver_of_subrogation_required: false,
  created_at: "",
}

const gl = (change: Partial<CoveragePolicy> = {}): CoveragePolicy => ({
  coverage_type: "general_liability",
  expiration_date: "2027-06-15",
  each_occurrence: 1_000_000,
  aggregate: 2_000_000,
  additional_insured: null,
  waiver_of_subrogation: null,
  ...change,
})
const wc = (change: Partial<CoveragePolicy> = {}) =>
  gl({
    coverage_type: "workers_comp",
    each_occurrence: null,
    aggregate: null,
    ...change,
  })

const check = (policies: CoveragePolicy[], changes = {}) =>
  computeCompliance({ ...template, ...changes }, policies, TODAY)

describe("computeCompliance", () => {
  it("is missing without any approved policy", () => {
    expect(check([]).status).toBe("missing")
  })

  it("is compliant when limits are met exactly", () => {
    expect(check([gl(), wc()])).toEqual({
      status: "compliant",
      issues: [],
      failures: [],
    })
  })

  it.each([
    ["yesterday", "2026-06-14", "expired"],
    ["today (day 0)", "2026-06-15", "expiring"],
    ["in 7 days", "2026-06-22", "expiring"],
    ["in 30 days", "2026-07-15", "expiring"],
    ["in 31 days", "2026-07-16", "compliant"],
  ])("policy expiring %s", (_, expiration_date, status) => {
    expect(check([gl({ expiration_date }), wc()]).status).toBe(status)
  })

  it.each([
    ["a missing coverage", [gl()], {}],
    ["a low limit", [gl({ each_occurrence: 999_999 }), wc()], {}],
    ["an unknown limit", [gl({ aggregate: null }), wc()], {}],
    ["missing auto", [gl(), wc()], { auto_combined_single_min: 500_000 }],
    ["missing umbrella", [gl(), wc()], { umbrella_each_occurrence_min: 1 }],
    [
      "additional insured unknown",
      [gl(), wc()],
      { additional_insured_required: true },
    ],
    [
      "waiver refused",
      [
        gl({ waiver_of_subrogation: true }),
        wc({ waiver_of_subrogation: false }),
      ],
      { waiver_of_subrogation_required: true },
    ],
  ])("is non-compliant with %s", (_, policies, changes) => {
    const result = check(policies, changes)
    expect(result.status).toBe("non_compliant")
    expect(result.issues).toHaveLength(1)
  })

  it("does not ask for additional insured on workers' comp", () => {
    const result = check([gl({ additional_insured: true }), wc()], {
      additional_insured_required: true,
    })
    expect(result.status).toBe("compliant")
  })

  it("ignores coverages that are not required", () => {
    const auto = gl({
      coverage_type: "auto_liability",
      expiration_date: "2020-01-01",
    })
    expect(check([gl(), wc(), auto]).status).toBe("compliant")
  })

  it("returns the worst status and lists every issue", () => {
    const result = check([
      gl({ each_occurrence: 1, expiration_date: "2026-06-20" }),
      wc({ expiration_date: "2026-01-01" }),
    ])
    expect(result.status).toBe("expired")
    expect(result.issues).toHaveLength(3)
    expect(result.failures).toEqual([
      { coverage: "general_liability", field: "each_occurrence" },
      { coverage: "workers_comp", field: "expiration_date" },
    ])
  })
})

describe("mergePolicies", () => {
  it("keeps the later expiration, and the new policy on ties", () => {
    const older = gl({ expiration_date: "2026-01-01" })
    const tied = gl({ each_occurrence: 5 })
    expect(mergePolicies([gl()], [older, wc()])).toEqual([gl(), wc()])
    expect(mergePolicies([gl()], [tied])).toEqual([tied])
  })
})
