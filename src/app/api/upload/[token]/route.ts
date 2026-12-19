import { after } from "next/server"

import { finishUpload, startUpload } from "@/lib/certificates"
import { processCertificate } from "@/lib/extraction"
import { resolveUploadToken } from "@/lib/upload-links"

/** Leaves time for extraction, which runs after the response. */
export const maxDuration = 300

type Context = { params: Promise<{ token: string }> }
type Link = NonNullable<Awaited<ReturnType<typeof resolveUploadToken>>>

const fail = (status: number, error: string) =>
  Response.json({ error }, { status })

/** The token in the URL is the only credential of the public upload page. */
async function withLink(
  { params }: Context,
  handle: (link: Link) => Promise<Response>
) {
  try {
    const link = await resolveUploadToken((await params).token)
    return link ? await handle(link) : fail(404, "This link has expired.")
  } catch (error) {
    console.error("Portal upload failed:", error)
    return fail(500, "Something went wrong. Try again in a moment.")
  }
}

/** Returns signed URLs for sending the files to Storage. */
export const POST = (request: Request, context: Context) =>
  withLink(context, async (link) => {
    const result = await startUpload(link, request)
    if (!result.ok) return fail(result.status, result.error)
    return Response.json({ uploads: result.uploads })
  })

/** Turns the stored files into certificates and uses up the link. */
export const PUT = (request: Request, context: Context) =>
  withLink(context, async (link) => {
    const result = await finishUpload(
      {
        orgId: link.orgId,
        subcontractorId: link.subcontractorId,
        source: "portal",
        uploadRequestId: link.id,
      },
      request
    )
    if (!result.ok) return fail(result.status, result.error)
    after(() => Promise.all(result.ids.map(processCertificate)))
    return Response.json({ ok: true })
  })
