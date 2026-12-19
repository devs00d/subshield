import { after } from "next/server"
import { z } from "zod"

import { getMembership } from "@/lib/auth"
import { isReadOnly, READ_ONLY_MESSAGE } from "@/lib/billing"
import { finishUpload, startUpload } from "@/lib/certificates"
import { processCertificate } from "@/lib/extraction"
import { createClient } from "@/lib/supabase/server"

/** Leaves time for extraction, which runs after the response. */
export const maxDuration = 300

type Context = { params: Promise<{ id: string }> }

const fail = (status: number, error: string) =>
  Response.json({ error }, { status })

/** "Upload on their behalf": an org user uploads a sub's certificate. */
async function withSub(
  { params }: Context,
  handle: (owner: {
    orgId: string
    subcontractorId: string
  }) => Promise<Response>
) {
  try {
    const supabase = await createClient()
    const { data } = await supabase.auth.getUser()
    if (!data.user) return fail(401, "Sign in again to upload.")

    const membership = await getMembership()
    const id = z.guid().safeParse((await params).id)
    if (!membership || !id.success) return fail(404, "Subcontractor not found.")
    if (isReadOnly(membership.org)) return fail(403, READ_ONLY_MESSAGE)

    const { data: sub, error } = await supabase
      .from("subcontractors")
      .select("id, org_id")
      .eq("id", id.data)
      .eq("org_id", membership.org.id)
      .is("archived_at", null)
      .maybeSingle()
    if (error) throw new Error(`Could not load sub: ${error.message}`)
    if (!sub) return fail(404, "Subcontractor not found.")

    return await handle({ orgId: sub.org_id, subcontractorId: sub.id })
  } catch (error) {
    console.error("Manual upload failed:", error)
    return fail(500, "Something went wrong. Try again in a moment.")
  }
}

/** Returns signed URLs for sending the files to Storage. */
export const POST = (request: Request, context: Context) =>
  withSub(context, async (owner) => {
    const result = await startUpload(owner, request)
    if (!result.ok) return fail(result.status, result.error)
    return Response.json({ uploads: result.uploads })
  })

/** Turns the stored files into certificates. */
export const PUT = (request: Request, context: Context) =>
  withSub(context, async (owner) => {
    const result = await finishUpload({ ...owner, source: "manual" }, request)
    if (!result.ok) return fail(result.status, result.error)
    after(() => Promise.all(result.ids.map(processCertificate)))
    return Response.json({ ok: true })
  })
