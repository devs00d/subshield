import { z } from "zod"

/** "$1,000,000" to 1000000. Blank is null, which means the coverage is not required. */
const optionalAmount = z.string().transform((value, ctx) => {
  const digits = value.replace(/[$,\s]/g, "")
  if (digits === "") return null
  const amount = /^\d{1,12}$/.test(digits) ? Number(digits) : 0
  if (amount > 0) return amount
  ctx.addIssue({
    code: "custom",
    message: "Enter a whole dollar amount, or leave this blank.",
  })
  return z.NEVER
})

/** Unchecked checkboxes are missing from the form data. */
const checkbox = z
  .literal("on")
  .optional()
  .transform((value) => value === "on")

export const templateSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Enter a name.")
      .max(100, "Use 100 characters or fewer."),
    gl_each_occurrence_min: optionalAmount,
    gl_aggregate_min: optionalAmount,
    auto_combined_single_min: optionalAmount,
    umbrella_each_occurrence_min: optionalAmount,
    workers_comp_required: checkbox,
    additional_insured_required: checkbox,
    waiver_of_subrogation_required: checkbox,
  })
  .refine(
    // General Liability is only checked when it has a per-occurrence minimum.
    (value) =>
      value.gl_aggregate_min === null || value.gl_each_occurrence_min !== null,
    {
      path: ["gl_each_occurrence_min"],
      message: "Enter this too, or clear the aggregate.",
    }
  )

export type TemplateField = keyof z.input<typeof templateSchema>
