import { z } from "zod"

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use ${max} characters or fewer.`)
    .transform((value) => value || null)

/** Fields shared by the add/edit form and the CSV import. */
export const contactSchema = z.object({
  company_name: z
    .string()
    .trim()
    .min(1, "Enter a company name.")
    .max(200, "Use 200 characters or fewer."),
  contact_email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Enter a valid email address.")),
  contact_name: optionalText(200),
  trade: optionalText(100),
  contact_phone: optionalText(50),
})

/** An empty selection means "use the org's default template". */
export const templateIdSchema = z
  .union([z.literal(""), z.guid()])
  .transform((value) => value || null)

export const subcontractorSchema = contactSchema.extend({
  requirement_template_id: templateIdSchema,
})

export type ContactInput = z.input<typeof contactSchema>
export type SubcontractorField = keyof z.input<typeof subcontractorSchema>

/** Two rows are the same sub if company name and email match, ignoring case. */
export function duplicateKey(sub: {
  company_name: string
  contact_email: string
}) {
  return JSON.stringify([
    sub.company_name.trim().toLowerCase(),
    sub.contact_email.trim().toLowerCase(),
  ])
}
