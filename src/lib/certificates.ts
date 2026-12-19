import "server-only"

import { randomUUID } from "node:crypto"
import { z } from "zod"

import { createAdminClient } from "@/lib/supabase/admin"
import type { Enums } from "@/lib/supabase/database.types"
import {
  detectUploadType,
  MAX_FILE_BYTES,
  MAX_FILES,
  UPLOAD_EXTENSIONS,
  type UploadTarget,
} from "@/lib/upload-rules"

/**
 * Uploads take two requests, so files never pass through our own server and
 * its body size limit:
 *   1. `startUpload` returns one signed URL per file.
 *   2. The browser sends each file straight to Storage.
 *   3. `finishUpload` checks the stored files and creates the certificates.
 */

const BUCKET = "certificates"
const MAX_BODY_BYTES = 16 * 1024

type Owner = { orgId: string; subcontractorId: string }
type Failure = { ok: false; status: number; error: string }

const fail = (status: number, error: string): Failure => ({
  ok: false,
  status,
  error,
})
const UNREADABLE = fail(400, "The upload could not be read. Try again.")

async function readJson(request: Request): Promise<unknown> {
  const length = Number(request.headers.get("content-length"))
  if (!length || length > MAX_BODY_BYTES) return null
  return request.json().catch(() => null)
}

const startSchema = z.object({
  files: z
    .array(
      z.object({
        ext: z.enum(UPLOAD_EXTENSIONS),
        size: z.number().int().positive().max(MAX_FILE_BYTES),
      })
    )
    .min(1)
    .max(MAX_FILES),
})

/** Step 1. The caller must check access to the sub first. */
export async function startUpload(
  { orgId, subcontractorId }: Owner,
  request: Request
): Promise<{ ok: true; uploads: UploadTarget[] } | Failure> {
  const parsed = startSchema.safeParse(await readJson(request))
  if (!parsed.success) {
    return fail(400, `Choose 1 to ${MAX_FILES} files, up to 10 MB each.`)
  }

  const bucket = createAdminClient().storage.from(BUCKET)
  const uploads: UploadTarget[] = []
  for (const { ext } of parsed.data.files) {
    const path = `${orgId}/${subcontractorId}/${randomUUID()}.${ext}`
    const { data, error } = await bucket.createSignedUploadUrl(path)
    if (error) throw new Error(`Could not sign upload: ${error.message}`)
    uploads.push({ path, url: data.signedUrl })
  }
  return { ok: true, uploads }
}

const finishSchema = z.object({
  files: z
    .array(z.object({ path: z.string().max(200), name: z.string().max(1000) }))
    .min(1)
    .max(MAX_FILES),
})

const FILE_NAME = new RegExp(
  `^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\\.(${UPLOAD_EXTENSIONS.join("|")})$`
)

/** Paths come back from the browser, so they must be ones we could have issued for this sub. */
export function isOwnPath(path: string, { orgId, subcontractorId }: Owner) {
  const folder = `${orgId}/${subcontractorId}/`
  return path.startsWith(folder) && FILE_NAME.test(path.slice(folder.length))
}

/** Marks the link as used. Returns false if another submission got there first. */
async function claimUploadRequest(id: string) {
  const now = new Date().toISOString()
  const { data, error } = await createAdminClient()
    .from("upload_requests")
    .update({ used_at: now })
    .eq("id", id)
    .is("used_at", null)
    .is("revoked_at", null)
    .gt("expires_at", now)
    .select("id")
  if (error) throw new Error(`Could not claim upload link: ${error.message}`)
  return data.length > 0
}

/**
 * Step 3. Creates a certificate for every file, or for none. Uses the service
 * role, so the caller must check access to the sub first.
 *
 * Files that fail the check are deleted. Others never are, because a repeated
 * request could otherwise delete files the first one just saved.
 */
export async function finishUpload(
  {
    orgId,
    subcontractorId,
    source,
    uploadRequestId = null,
  }: Owner & {
    source: Enums<"certificate_source">
    uploadRequestId?: string | null
  },
  request: Request
): Promise<{ ok: true; ids: string[] } | Failure> {
  const parsed = finishSchema.safeParse(await readJson(request))
  if (!parsed.success) return UNREADABLE
  const { files } = parsed.data
  const paths = files.map((file) => file.path)
  if (
    new Set(paths).size !== paths.length ||
    !paths.every((path) => isOwnPath(path, { orgId, subcontractorId }))
  ) {
    return UNREADABLE
  }

  const admin = createAdminClient()
  const { data: existing, error: existingError } = await admin
    .from("certificates")
    .select("id")
    .in("file_path", paths)
    .limit(1)
  if (existingError) {
    throw new Error(`Could not check files: ${existingError.message}`)
  }
  if (existing.length > 0) return fail(409, "These files were already sent.")

  const bucket = admin.storage.from(BUCKET)
  const rows = []
  for (const { path, name } of files) {
    const { data: file, error } = await bucket.download(path)
    if (error) {
      console.error("Uploaded file not readable:", error.message)
      return fail(400, "The upload did not finish. Try again.")
    }
    // The browser checked this too, but it can be bypassed.
    const type = await detectUploadType(file)
    if (file.size > MAX_FILE_BYTES || !type || !path.endsWith(`.${type.ext}`)) {
      const { error: removeError } = await bucket.remove([path])
      if (removeError) {
        console.error("Upload cleanup failed:", removeError.message)
      }
      return fail(400, "Every file must be a PDF, JPG or PNG up to 10 MB.")
    }
    rows.push({
      org_id: orgId,
      subcontractor_id: subcontractorId,
      upload_request_id: uploadRequestId,
      source,
      status: "processing" as const,
      file_path: path,
      // Postgres rejects NUL characters, and other control characters garble the UI.
      file_name: name.replace(/\p{Cc}/gu, "").slice(0, 255),
      file_size_bytes: file.size,
      mime_type: type.mime,
    })
  }

  // Claimed after checking the files, so a failed transfer does not use up the link.
  if (uploadRequestId && !(await claimUploadRequest(uploadRequestId))) {
    return fail(404, "This link has expired.")
  }

  const { data, error } = await admin
    .from("certificates")
    .insert(rows)
    .select("id")
  if (error) {
    if (uploadRequestId) {
      const { error: releaseError } = await admin
        .from("upload_requests")
        .update({ used_at: null })
        .eq("id", uploadRequestId)
      if (releaseError) {
        console.error("Upload link release failed:", releaseError.message)
      }
    }
    throw new Error(`Could not save certificate: ${error.message}`)
  }
  return { ok: true, ids: data.map((certificate) => certificate.id) }
}
