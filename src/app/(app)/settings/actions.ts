"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { requireOrg } from "@/lib/auth"
import { READ_ONLY_MESSAGE } from "@/lib/billing"
import { organizationSchema, type OrganizationField } from "@/lib/organization"
import {
  templateSchema,
  type TemplateField,
} from "@/lib/requirement-templates"
import { createClient } from "@/lib/supabase/server"

export type TemplateResult = {
  error?: string
  fieldErrors?: Partial<Record<TemplateField, string[]>>
}

const FAILED = "We could not save this. Try again in a moment."
const NOT_FOUND = "This template no longer exists. Reload the page."

/** Templates decide every sub's status, so all pages are refreshed. */
function saved(): TemplateResult {
  revalidatePath("/", "layout")
  return {}
}

export type OrganizationResult = {
  error?: string
  fieldErrors?: Partial<Record<OrganizationField, string[]>>
}

export async function updateOrganization(
  formData: FormData
): Promise<OrganizationResult> {
  const { org, readOnly, canManage } = await requireOrg()
  if (readOnly) return { error: READ_ONLY_MESSAGE }
  if (!canManage) return { error: "Only owners and admins can change these." }

  const parsed = organizationSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors }
  }
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("organizations")
    .update(parsed.data)
    .eq("id", org.id)
    .select("id")
  if (error || data.length === 0) {
    console.error("Organization update failed:", error?.code, error?.message)
    return { error: FAILED }
  }
  // The name is in the header of every page.
  revalidatePath("/", "layout")
  return {}
}

/** Creates a template when `id` is null, otherwise updates it. */
export async function saveTemplate(
  id: string | null,
  formData: FormData
): Promise<TemplateResult> {
  const { org, readOnly } = await requireOrg()
  if (readOnly) return { error: READ_ONLY_MESSAGE }
  const parsed = templateSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors }
  }

  const supabase = await createClient()
  if (id === null) {
    const { error } = await supabase
      .from("requirement_templates")
      .insert({ ...parsed.data, org_id: org.id })
    if (error) {
      console.error("Template insert failed:", error.code, error.message)
      return { error: FAILED }
    }
    return saved()
  }

  const templateId = z.guid().safeParse(id)
  if (!templateId.success) return { error: NOT_FOUND }
  const { data, error } = await supabase
    .from("requirement_templates")
    .update(parsed.data)
    .eq("id", templateId.data)
    .eq("org_id", org.id)
    .select("id")
  if (error) {
    console.error("Template update failed:", error.code, error.message)
    return { error: FAILED }
  }
  return data.length > 0 ? saved() : { error: NOT_FOUND }
}

export async function makeDefaultTemplate(id: string): Promise<TemplateResult> {
  const { org, readOnly } = await requireOrg()
  if (readOnly) return { error: READ_ONLY_MESSAGE }
  const templateId = z.guid().safeParse(id)
  if (!templateId.success) return { error: NOT_FOUND }

  const supabase = await createClient()
  const { data: template, error: loadError } = await supabase
    .from("requirement_templates")
    .select("id")
    .eq("id", templateId.data)
    .eq("org_id", org.id)
    .maybeSingle()
  if (loadError) {
    console.error("Template load failed:", loadError.code, loadError.message)
    return { error: FAILED }
  }
  if (!template) return { error: NOT_FOUND }

  const { error } = await supabase.rpc("set_default_template", {
    _template_id: template.id,
  })
  if (error) {
    if (error.code === "P0002") return { error: NOT_FOUND }
    console.error("Default template failed:", error.code, error.message)
    return {
      error:
        error.code === "PGRST202"
          ? "The database is missing migration 0005_set_default_template.sql."
          : FAILED,
    }
  }
  return saved()
}

/** Subs that used the template fall back to the default, so the default must stay. */
export async function deleteTemplate(id: string): Promise<TemplateResult> {
  const { org, readOnly } = await requireOrg()
  if (readOnly) return { error: READ_ONLY_MESSAGE }
  const templateId = z.guid().safeParse(id)
  if (!templateId.success) return { error: NOT_FOUND }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from("requirement_templates")
    .delete()
    .eq("id", templateId.data)
    .eq("org_id", org.id)
    .eq("is_default", false)
    .select("id")
  if (error) {
    console.error("Template delete failed:", error.code, error.message)
    return { error: FAILED }
  }
  return data.length > 0
    ? saved()
    : { error: "This template is the default or no longer exists. Reload the page." }
}
