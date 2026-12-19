import { ArrowLeft } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { z } from "zod"

import { ImageViewer } from "@/app/(app)/review/[certificateId]/image-viewer"
import { ReviewForm } from "@/app/(app)/review/[certificateId]/review-form"
import { AutoRefresh } from "@/components/auto-refresh"
import { PolicyTable } from "@/components/policy-table"
import { RetryExtractionButton } from "@/components/retry-extraction-button"
import { requireOrg } from "@/lib/auth"
import { extractedSchema } from "@/lib/certificate-data"
import { listReviewQueue, listTemplates } from "@/lib/data"
import { isStuck } from "@/lib/extraction-status"
import { formatTimestamp, todayIso } from "@/lib/format"
import { getUserEmails } from "@/lib/members"
import { pickTemplate } from "@/lib/requirements"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Review certificate" }

/** "Read again" runs extraction inside a server action on this page. */
export const maxDuration = 300

const SIGNED_URL_SECONDS = 10 * 60

export default async function ReviewPage({
  params,
}: {
  params: Promise<{ certificateId: string }>
}) {
  const { org } = await requireOrg()
  const { certificateId } = await params
  if (!z.guid().safeParse(certificateId).success) notFound()

  const supabase = await createClient()
  const { data: certificate, error } = await supabase
    .from("certificates")
    .select(
      `*, policies(*),
       sub:subcontractors!inner(
         id, company_name, requirement_template_id, current_policies(*)
       )`
    )
    .eq("id", certificateId)
    .eq("org_id", org.id)
    .maybeSingle()
  if (error) throw new Error(`Could not load certificate: ${error.message}`)
  if (!certificate) notFound()

  const [queue, templates, signed] = await Promise.all([
    listReviewQueue(org.id),
    listTemplates(org.id),
    supabase.storage
      .from("certificates")
      .createSignedUrl(certificate.file_path, SIGNED_URL_SECONDS),
  ])
  if (signed.error) console.error("Signed URL failed:", signed.error.message)

  const { sub } = certificate
  const position = queue.findIndex((item) => item.id === certificate.id)
  const hrefAt = (index: number) =>
    position >= 0 && queue[index] ? `/review/${queue[index].id}` : null

  const url = signed.data?.signedUrl
  const title = certificate.file_name ?? "Certificate"

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="grid gap-2">
        <Link
          href="/review"
          className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Review queue
        </Link>
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h1 className="text-xl font-semibold wrap-anywhere">
            <Link href={`/subs/${sub.id}`} className="hover:underline">
              {sub.company_name}
            </Link>
          </h1>
          <p className="text-sm text-muted-foreground">
            Received {formatTimestamp(certificate.created_at)}
            {position >= 0 && ` · ${position + 1} of ${queue.length}`}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="h-[70dvh] overflow-hidden rounded-lg border bg-muted lg:sticky lg:top-20 lg:h-[calc(100dvh-6.5rem)]">
          {!url ? (
            <p className="p-6 text-sm">
              The document could not be opened. Reload the page to try again.
            </p>
          ) : certificate.mime_type === "application/pdf" ? (
            <iframe src={url} title={title} className="size-full" />
          ) : (
            <ImageViewer src={url} alt={title} />
          )}
        </div>

        {certificate.status === "pending_review" ? (
          <ReviewForm
            key={certificate.id}
            certificateId={certificate.id}
            companyName={sub.company_name}
            extracted={
              extractedSchema.safeParse(certificate.extracted_json).data ?? null
            }
            extractionError={certificate.extraction_error}
            template={pickTemplate(templates, sub.requirement_template_id)}
            currentPolicies={sub.current_policies}
            today={todayIso()}
            previousHref={hrefAt(position - 1)}
            nextHref={hrefAt(position + 1)}
          />
        ) : certificate.status === "processing" ? (
          <div className="grid content-start justify-items-start gap-3 text-sm">
            {isStuck(certificate.created_at) ? (
              <>
                <p>This certificate has not been read yet.</p>
                <RetryExtractionButton certificateId={certificate.id} />
              </>
            ) : (
              <>
                <p role="status">
                  Reading the certificate. This usually takes under a minute.
                </p>
                <AutoRefresh />
              </>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 content-start gap-4 text-sm">
            <p>
              {certificate.status === "approved" ? "Approved" : "Rejected"}
              {certificate.reviewed_by &&
                ` by ${(await getUserEmails([certificate.reviewed_by])).get(certificate.reviewed_by) ?? "a former user"}`}
              {certificate.reviewed_at &&
                ` on ${formatTimestamp(certificate.reviewed_at)}`}
            </p>
            {certificate.rejection_reason && (
              <p className="whitespace-pre-wrap wrap-anywhere">
                {certificate.rejection_reason}
              </p>
            )}
            {certificate.status === "approved" && (
              <PolicyTable
                policies={certificate.policies}
                emptyText="No policies were saved."
              />
            )}
          </div>
        )}
      </div>
    </div>
  )
}
