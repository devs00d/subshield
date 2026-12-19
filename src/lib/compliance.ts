import { formatDate, formatMoney } from "@/lib/format"
import { COVERAGE_LABELS } from "@/lib/requirements"
import type { Enums, Tables } from "@/lib/supabase/database.types"

export type ComplianceStatus =
  | "missing"
  | "expired"
  | "non_compliant"
  | "expiring"
  | "compliant"

type Coverage = Enums<"coverage_type">
type Template = Tables<"requirement_templates">

/** The parts of a policy that matter. View columns are typed as nullable. */
export type CoveragePolicy = Pick<
  Tables<"current_policies">,
  | "coverage_type"
  | "expiration_date"
  | "each_occurrence"
  | "aggregate"
  | "additional_insured"
  | "waiver_of_subrogation"
>

/** The policy value that fails, so the UI can highlight it. */
export type Failure = {
  coverage: Coverage
  field:
    | "expiration_date"
    | "each_occurrence"
    | "aggregate"
    | "additional_insured"
    | "waiver_of_subrogation"
}

export const EXPIRING_DAYS = 30

/** What the template asks of one coverage, or null if it is not required. */
export function requirementFor(
  template: Template | undefined,
  coverage: Coverage | null
) {
  if (!template) return null

  let minimums: { eachOccurrence: number | null; aggregate: number | null }
  switch (coverage) {
    case "general_liability":
      if (template.gl_each_occurrence_min === null) return null
      minimums = {
        eachOccurrence: template.gl_each_occurrence_min,
        aggregate: template.gl_aggregate_min,
      }
      break
    case "auto_liability":
      if (template.auto_combined_single_min === null) return null
      minimums = {
        eachOccurrence: template.auto_combined_single_min,
        aggregate: null,
      }
      break
    case "umbrella":
      if (template.umbrella_each_occurrence_min === null) return null
      minimums = {
        eachOccurrence: template.umbrella_each_occurrence_min,
        aggregate: null,
      }
      break
    case "workers_comp":
      if (!template.workers_comp_required) return null
      minimums = { eachOccurrence: null, aggregate: null }
      break
    default:
      return null
  }

  return {
    ...minimums,
    // ACORD 25 marks additional insured as N/A for workers' comp.
    additionalInsured:
      template.additional_insured_required && coverage !== "workers_comp",
    waiverOfSubrogation: template.waiver_of_subrogation_required,
  }
}

const REQUIRABLE: Coverage[] = [
  "general_liability",
  "auto_liability",
  "umbrella",
  "workers_comp",
]
const SEVERITY: ComplianceStatus[] = [
  "missing",
  "expired",
  "non_compliant",
  "expiring",
  "compliant",
]

/** Whole days between two "YYYY-MM-DD" dates. */
export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)

/**
 * Compares a sub's policies in force with the requirements. Returns the worst
 * status and every issue. Dates are "YYYY-MM-DD". A policy is still valid on
 * its expiration date.
 */
export function computeCompliance(
  template: Template | undefined,
  currentPolicies: CoveragePolicy[],
  today: string
): { status: ComplianceStatus; issues: string[]; failures: Failure[] } {
  if (currentPolicies.length === 0) {
    return {
      status: "missing",
      issues: ["No approved certificate on file"],
      failures: [],
    }
  }

  const issues: string[] = []
  const failures: Failure[] = []
  let status: ComplianceStatus = "compliant"
  const report = (
    next: ComplianceStatus,
    issue: string,
    failure?: Failure
  ) => {
    issues.push(issue)
    if (failure) failures.push(failure)
    if (SEVERITY.indexOf(next) < SEVERITY.indexOf(status)) status = next
  }

  for (const coverage of REQUIRABLE) {
    const requirement = requirementFor(template, coverage)
    if (!requirement) continue

    const label = COVERAGE_LABELS[coverage]
    const policy = currentPolicies.find((p) => p.coverage_type === coverage)
    if (!policy?.expiration_date) {
      report("non_compliant", `${label} is missing`)
      continue
    }

    const days = daysBetween(today, policy.expiration_date)
    const date = formatDate(policy.expiration_date)
    if (days < 0) {
      report("expired", `${label} expired on ${date}`, {
        coverage,
        field: "expiration_date",
      })
    } else if (days <= EXPIRING_DAYS) {
      const when =
        days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`
      report("expiring", `${label} expires ${when} (${date})`)
    }

    const limits = [
      ["each_occurrence", requirement.eachOccurrence, "limit"],
      ["aggregate", requirement.aggregate, "aggregate limit"],
    ] as const
    for (const [field, minimum, name] of limits) {
      const value = policy[field]
      if (minimum === null || (value !== null && value >= minimum)) continue
      report(
        "non_compliant",
        value === null
          ? `${label} ${name} is unknown. ${formatMoney(minimum)} is required`
          : `${label} ${name} is ${formatMoney(value)}. ${formatMoney(minimum)} is required`,
        { coverage, field }
      )
    }

    if (requirement.additionalInsured && !policy.additional_insured) {
      report("non_compliant", `${label} does not list you as additional insured`, {
        coverage,
        field: "additional_insured",
      })
    }
    if (requirement.waiverOfSubrogation && !policy.waiver_of_subrogation) {
      report("non_compliant", `${label} has no waiver of subrogation`, {
        coverage,
        field: "waiver_of_subrogation",
      })
    }
  }

  return { status, issues, failures }
}

/**
 * The policies that would be in force after approving `incoming`. Mirrors the
 * current_policies view: latest expiration per coverage, newest approval on ties.
 */
export function mergePolicies(
  current: CoveragePolicy[],
  incoming: CoveragePolicy[]
) {
  const merged = new Map<Coverage | null, CoveragePolicy>()
  for (const policy of [...current, ...incoming]) {
    const existing = merged.get(policy.coverage_type)
    if (
      !existing ||
      (policy.expiration_date ?? "") >= (existing.expiration_date ?? "")
    ) {
      merged.set(policy.coverage_type, policy)
    }
  }
  return [...merged.values()]
}
