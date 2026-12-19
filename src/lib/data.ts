import "server-only"

import { createClient } from "@/lib/supabase/server"

/** Supabase returns at most 1,000 rows per request by default. */
const PAGE_SIZE = 1000

/** Every sub of the org, including archived ones, with dashboard summary fields. */
export async function listSubcontractors(orgId: string) {
  const supabase = await createClient()
  const fetchPage = (from: number) =>
    supabase
      .from("subcontractors")
      .select(
        `id, company_name, contact_email, trade, archived_at,
         requirement_template_id, current_policies(*),
         notifications(sent_at)`
      )
      .eq("org_id", orgId)
      .eq("notifications.kind", "upload_request")
      .order("sent_at", { referencedTable: "notifications", ascending: false })
      .limit(1, { referencedTable: "notifications" })
      .order("company_name")
      .order("id")
      .range(from, from + PAGE_SIZE - 1)

  const subs = []
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await fetchPage(from)
    if (error) throw new Error(`Could not load subs: ${error.message}`)
    subs.push(...data)
    if (data.length < PAGE_SIZE) return subs
  }
}

/** The org's requirement templates, default first. */
export async function listTemplates(orgId: string) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("requirement_templates")
    .select("*")
    .eq("org_id", orgId)
    .order("is_default", { ascending: false })
    .order("name")
  if (error) throw new Error(`Could not load templates: ${error.message}`)
  return data
}

/** How many active subs use each template, and how many follow the default. */
export async function countTemplateUse(orgId: string) {
  const supabase = await createClient()
  const [templates, unassigned] = await Promise.all([
    supabase
      .from("requirement_templates")
      .select("id, subcontractors(count)")
      .eq("org_id", orgId)
      .is("subcontractors.archived_at", null),
    supabase
      .from("subcontractors")
      .select("id", { count: "exact", head: true })
      .eq("org_id", orgId)
      .is("archived_at", null)
      .is("requirement_template_id", null),
  ])
  const error = templates.error ?? unassigned.error
  if (error) throw new Error(`Could not count template use: ${error.message}`)
  return {
    assigned: new Map(
      (templates.data ?? []).map((template) => [
        template.id,
        template.subcontractors[0]?.count ?? 0,
      ])
    ),
    unassigned: unassigned.count ?? 0,
  }
}

/** Certificates waiting for review, oldest first. */
export async function listReviewQueue(orgId: string) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("certificates")
    .select(
      "id, created_at, file_name, source, sub:subcontractors!inner(company_name)"
    )
    .eq("org_id", orgId)
    .eq("status", "pending_review")
    .order("created_at")
    .order("id")
  if (error) throw new Error(`Could not load queue: ${error.message}`)
  return data
}
