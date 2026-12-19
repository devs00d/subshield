import { z } from "zod"

import { Constants } from "@/lib/supabase/database.types"

const coverageType = z.enum(Constants.public.Enums.coverage_type)
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

/** What the model must return, saved as `certificates.extracted_json`. */
export const extractedSchema = z.object({
  insured_name: z.string().nullable(),
  certificate_holder: z.string().nullable(),
  producer: z.string().nullable(),
  policies: z.array(
    z.object({
      coverage_type: coverageType,
      insurer_name: z.string().nullable(),
      policy_number: z.string().nullable(),
      effective_date: isoDate.nullable(),
      expiration_date: isoDate.nullable(),
      each_occurrence: z.number().nullable(),
      aggregate: z.number().nullable(),
      additional_insured: z.boolean().nullable(),
      waiver_of_subrogation: z.boolean().nullable(),
    })
  ),
  warnings: z.array(z.string()),
})
export type Extracted = z.infer<typeof extractedSchema>

const amount = z
  .number("Enter an amount, such as 1,000,000.")
  .min(0, "Enter a positive amount.")
  .max(999_999_999_999, "This amount is too large.")
  .nullable()
const text = z
  .string()
  .trim()
  .max(200, "Use 200 characters or fewer.")
  .transform((value) => value || null)

/** One policy as confirmed by the reviewer. Checked in the form and again on the server. */
export const policySchema = z
  .object({
    coverage_type: coverageType,
    insurer_name: text,
    policy_number: text,
    effective_date: z.iso.date("Enter a valid date.").nullable(),
    expiration_date: z.iso.date("Enter the expiration date."),
    each_occurrence: amount,
    aggregate: amount,
    additional_insured: z.boolean().nullable(),
    waiver_of_subrogation: z.boolean().nullable(),
  })
  .refine(
    (policy) =>
      !policy.effective_date || policy.effective_date <= policy.expiration_date,
    {
      path: ["expiration_date"],
      error: "This is before the effective date.",
    }
  )
export type PolicyInput = z.input<typeof policySchema>

export const policiesSchema = z.array(policySchema).min(1).max(20)

const COMPANY_WORDS =
  /\b(the|and|inc|incorporated|llc|llp|lp|ltd|limited|co|company|corp|corporation)\b/g

const words = (name: string) =>
  name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/\p{M}|['’.]/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(COMPANY_WORDS, " ")
    .split(" ")
    .filter(Boolean)

/** Dice coefficient on letter pairs: 1 is identical, 0 has nothing in common. */
function similarity(a: string, b: string) {
  if (a === b) return 1
  const pairs = (text: string) =>
    Array.from({ length: Math.max(0, text.length - 1) }, (_, i) =>
      text.slice(i, i + 2)
    )
  const left = pairs(a)
  const right = pairs(b)
  const total = left.length + right.length
  let shared = 0
  for (const pair of left) {
    const index = right.indexOf(pair)
    if (index < 0) continue
    right.splice(index, 1)
    shared++
  }
  return total === 0 ? 0 : (2 * shared) / total
}

/**
 * Tolerates legal suffixes, punctuation, typos and "DBA" names. Every word of
 * the shorter name must appear in the longer one, so that a shared trade word
 * ("Zed Electric", "Ace Electric") is not enough.
 */
export function namesRoughlyMatch(a: string, b: string) {
  const [short, long] = [words(a), words(b)].sort((x, y) => x.length - y.length)
  if (short.length === 0) return a.trim().toLowerCase() === b.trim().toLowerCase()
  if (short.join("") === long.join("")) return true
  return short.every((word) =>
    long.some((other) => similarity(word, other) >= 0.7)
  )
}
