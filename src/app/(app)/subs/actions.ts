"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { requireOrg } from "@/lib/auth"
import { READ_ONLY_MESSAGE } from "@/lib/billing"
import { listSubcontractors } from "@/lib/data"
import { MAX_IMPORT_ROWS } from "@/lib/subcontractor-import"
import {
  contactSchema,
  duplicateKey,
  subcontractorSchema,
  templateIdSchema,
  type SubcontractorField,
} from "@/lib/subcontractors"
import { createClient } from "@/lib/supabase/server"
import type { TablesUpdate } from "@/lib/supabase/database.types"

export type ActionResult = {
  error?: string
  fieldErrors?: Partial<Record<SubcontractorField, string[]>>
  /** Set when a new sub was created. */
  createdId?: string
}

const SAVE_FAILED = "We could not save this. Try again in a moment."
const NOT_FOUND = "This subcontractor no longer exists."

/** The foreign key does not check the org, so another org's template must be caught here. */
async function isOwnTemplate(templateId: string | null, orgId: string) {
  if (!templateId) return true
  const supabase = await createClient()
  const { data } = await supabase
    .from("requirement_templates")
    .select("id")
    .eq("id", templateId)
    .eq("org_id", orgId)
    .maybeSingle()
  return data !== null
}

async function updateSub(
  id: unknown,
  orgId: string,
  values: TablesUpdate<"subcontractors">
): Promise<ActionResult> {
  const subId = z.guid().safeParse(id)
  if (!subId.success) return { error: NOT_FOUND }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from("subcontractors")
    .update(values)
    .eq("id", subId.data)
    .eq("org_id", orgId)
    .select("id")
    .maybeSingle()
  if (error) {
    console.error("Subcontractor update failed:", error.code, error.message)
    return { error: SAVE_FAILED }
  }
  if (!data) return { error: NOT_FOUND }

  revalidatePath("/dashboard")
  revalidatePath(`/subs/${subId.data}`)
  return {}
}

/** Creates a sub when `id` is null, otherwise updates it. */
export async function saveSubcontractor(
  id: string | null,
  formData: FormData
): Promise<ActionResult> {
  const { org, readOnly } = await requireOrg()
  if (readOnly) return { error: READ_ONLY_MESSAGE }

  const parsed = subcontractorSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors }
  }
  if (!(await isOwnTemplate(parsed.data.requirement_template_id, org.id))) {
    return {
      fieldErrors: { requirement_template_id: ["Choose a template from the list."] },
    }
  }

  if (id !== null) return updateSub(id, org.id, parsed.data)

  const supabase = await createClient()
  const { data, error } = await supabase
    .from("subcontractors")
    .insert({ ...parsed.data, org_id: org.id })
    .select("id")
    .single()
  if (error) {
    console.error("Subcontractor insert failed:", error.code, error.message)
    return { error: SAVE_FAILED }
  }
  revalidatePath("/dashboard")
  return { createdId: data.id }
}

export async function setRequirementTemplate(
  id: string,
  templateId: string
): Promise<ActionResult> {
  const { org, readOnly } = await requireOrg()
  if (readOnly) return { error: READ_ONLY_MESSAGE }
  const parsed = templateIdSchema.safeParse(templateId)
  if (!parsed.success || !(await isOwnTemplate(parsed.data, org.id))) {
    return { error: "Choose a template from the list." }
  }
  return updateSub(id, org.id, { requirement_template_id: parsed.data })
}

export async function setArchived(
  id: string,
  archived: boolean
): Promise<ActionResult> {
  const { org, readOnly } = await requireOrg()
  if (readOnly) return { error: READ_ONLY_MESSAGE }
  return updateSub(id, org.id, {
    archived_at: archived ? new Date().toISOString() : null,
  })
}

const importSchema = z.array(contactSchema).min(1).max(MAX_IMPORT_ROWS)

/** Inserts all rows or none. Rows that already exist are skipped, so a retry is safe. */
export async function importSubcontractors(
  rows: unknown
): Promise<{ error?: string; inserted?: number }> {
  const { org, readOnly } = await requireOrg()
  if (readOnly) return { error: READ_ONLY_MESSAGE }

  const parsed = importSchema.safeParse(rows)
  if (!parsed.success) {
    return { error: "Some rows are not valid. Choose the file again." }
  }

  const seen = new Set((await listSubcontractors(org.id)).map(duplicateKey))
  const newRows = parsed.data.filter((row) => {
    const key = duplicateKey(row)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })

  if (newRows.length > 0) {
    const supabase = await createClient()
    const { error } = await supabase
      .from("subcontractors")
      .insert(newRows.map((row) => ({ ...row, org_id: org.id })))
    if (error) {
      console.error("Subcontractor import failed:", error.code, error.message)
      return { error: "Nothing was imported. Try again in a moment." }
    }
  }
  revalidatePath("/dashboard")
  return { inserted: newRows.length }
}
