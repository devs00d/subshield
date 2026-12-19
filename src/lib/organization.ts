import { z } from "zod"

export const organizationNameSchema = z
  .string()
  .trim()
  .min(1, "Enter your company name.")
  .max(120, "Use 120 characters or fewer.")

export const organizationSchema = z.object({
  name: organizationNameSchema,
  /** Blank means replies go to the sending address. */
  reply_to_email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.union([z.literal(""), z.email()], "Enter a valid email address."))
    .transform((value) => value || null),
})

export type OrganizationField = keyof z.input<typeof organizationSchema>
