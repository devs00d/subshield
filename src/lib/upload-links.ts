import "server-only"

import { createHash, randomBytes } from "node:crypto"

import { appUrl } from "@/lib/env"
import { createAdminClient } from "@/lib/supabase/admin"

const LINK_LIFETIME_MS = 14 * 24 * 60 * 60 * 1000
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/

export const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex")

/**
 * Creates a fresh upload link and revokes the sub's earlier unused ones.
 * Uses the service role, so the caller must check access to the sub first.
 * `createdBy` is null when the reminder cron creates the link.
 *
 * The raw token exists only in the returned URL. Never store or log it.
 */
export async function createUploadRequest(
  subcontractorId: string,
  createdBy: string | null
) {
  const admin = createAdminClient()

  const { data: sub, error: subError } = await admin
    .from("subcontractors")
    .select("org_id")
    .eq("id", subcontractorId)
    .single()
  if (subError) throw new Error(`Could not load sub: ${subError.message}`)

  const token = randomBytes(32).toString("base64url")
  const { data: request, error: insertError } = await admin
    .from("upload_requests")
    .insert({
      org_id: sub.org_id,
      subcontractor_id: subcontractorId,
      token_hash: hashToken(token),
      expires_at: new Date(Date.now() + LINK_LIFETIME_MS).toISOString(),
      created_by: createdBy,
    })
    .select("id")
    .single()
  if (insertError) {
    throw new Error(`Could not create upload link: ${insertError.message}`)
  }

  const { error: revokeError } = await admin
    .from("upload_requests")
    .update({ revoked_at: new Date().toISOString() })
    .eq("subcontractor_id", subcontractorId)
    .neq("id", request.id)
    .is("used_at", null)
    .is("revoked_at", null)
  if (revokeError) {
    throw new Error(`Could not revoke old links: ${revokeError.message}`)
  }

  return `${appUrl()}/upload/${token}`
}

async function findByToken(token: string) {
  if (!TOKEN_PATTERN.test(token)) return null

  const { data, error } = await createAdminClient()
    .from("upload_requests")
    .select(
      `id, org_id, subcontractor_id, expires_at, used_at, revoked_at,
       sub:subcontractors!inner(
         company_name, archived_at,
         org:organizations!inner(name),
         template:requirement_templates(*)
       )`
    )
    .eq("token_hash", hashToken(token))
    .maybeSingle()
  if (error) throw new Error(`Could not look up upload link: ${error.message}`)
  return data
}

export function isUsable(
  request: {
    expires_at: string
    used_at: string | null
    revoked_at: string | null
    sub: { archived_at: string | null }
  },
  now = new Date()
) {
  return (
    request.used_at === null &&
    request.revoked_at === null &&
    request.sub.archived_at === null &&
    new Date(request.expires_at) > now
  )
}

/** The request with its sub, org and requirement template, or null if the link can't be used. */
export async function resolveUploadToken(token: string) {
  const request = await findByToken(token)
  if (!request || !isUsable(request)) return null

  const { sub, ...rest } = request
  let template = sub.template
  if (!template) {
    const { data, error } = await createAdminClient()
      .from("requirement_templates")
      .select("*")
      .eq("org_id", request.org_id)
      .eq("is_default", true)
      .maybeSingle()
    if (error) throw new Error(`Could not load template: ${error.message}`)
    template = data
  }

  return {
    id: rest.id,
    orgId: rest.org_id,
    subcontractorId: rest.subcontractor_id,
    orgName: sub.org.name,
    companyName: sub.company_name,
    template,
  }
}

/** For the "link has expired" page: who to ask for a new link, if the token was ever real. */
export async function getOrgNameForToken(token: string) {
  return (await findByToken(token))?.sub.org.name ?? null
}
