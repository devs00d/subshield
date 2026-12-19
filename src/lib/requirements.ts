import { formatMoney } from "@/lib/format"
import type { Enums, Tables } from "@/lib/supabase/database.types"

export const COVERAGE_LABELS: Record<Enums<"coverage_type">, string> = {
  general_liability: "General Liability",
  auto_liability: "Auto Liability",
  umbrella: "Umbrella",
  workers_comp: "Workers' Comp",
  professional: "Professional Liability",
  other: "Other",
}

/** The sub's own template, or the org's default when none is assigned. */
export function pickTemplate<T extends { id: string; is_default: boolean }>(
  templates: T[],
  templateId: string | null
) {
  return (
    templates.find((template) => template.id === templateId) ??
    templates.find((template) => template.is_default)
  )
}

/** The template in plain English, one line per requirement. */
export function describeRequirements(
  template: Tables<"requirement_templates">,
  orgName: string
) {
  const lines: string[] = []

  if (template.gl_each_occurrence_min !== null) {
    const aggregate =
      template.gl_aggregate_min !== null
        ? ` / ${formatMoney(template.gl_aggregate_min)} aggregate`
        : ""
    lines.push(
      `General Liability: ${formatMoney(template.gl_each_occurrence_min)} per occurrence${aggregate}`
    )
  }
  if (template.auto_combined_single_min !== null) {
    lines.push(
      `Auto Liability: ${formatMoney(template.auto_combined_single_min)} combined single limit`
    )
  }
  if (template.umbrella_each_occurrence_min !== null) {
    lines.push(
      `Umbrella: ${formatMoney(template.umbrella_each_occurrence_min)} per occurrence`
    )
  }
  if (template.workers_comp_required) lines.push("Workers' Comp required")
  if (template.additional_insured_required) {
    lines.push(`${orgName} must be listed as Additional Insured`)
  }
  if (template.waiver_of_subrogation_required) {
    lines.push("Waiver of subrogation required")
  }
  return lines
}
