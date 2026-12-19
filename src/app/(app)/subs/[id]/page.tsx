import { ArrowLeft } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { cache } from "react"
import { z } from "zod"

import { ActivityTimeline } from "@/app/(app)/subs/[id]/activity-timeline"
import { ArchiveButton } from "@/app/(app)/subs/[id]/archive-button"
import { CopyLinkButton } from "@/app/(app)/subs/[id]/copy-link-button"
import { ManualUploadDialog } from "@/app/(app)/subs/[id]/manual-upload-dialog"
import { TemplatePicker } from "@/app/(app)/subs/[id]/template-picker"
import { AutoRefresh } from "@/components/auto-refresh"
import { PolicyTable } from "@/components/policy-table"
import { SendRequestButton } from "@/components/send-request-button"
import { StatusBadge } from "@/components/status-badge"
import { SubcontractorDialog } from "@/components/subcontractor-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { requireOrg } from "@/lib/auth"
import { computeCompliance } from "@/lib/compliance"
import { listTemplates } from "@/lib/data"
import { isEmailConfigured } from "@/lib/email"
import { isStuck } from "@/lib/extraction-status"
import { formatTimestamp, todayIso } from "@/lib/format"
import { getUserEmails } from "@/lib/members"
import { describeRequirements, pickTemplate } from "@/lib/requirements"
import type { Enums } from "@/lib/supabase/database.types"
import { createClient } from "@/lib/supabase/server"

type Props = { params: Promise<{ id: string }> }

const CERTIFICATE_STATUS: Record<Enums<"certificate_status">, string> = {
  processing: "Processing",
  pending_review: "Pending review",
  approved: "Approved",
  rejected: "Rejected",
}
const CERTIFICATE_SOURCE: Record<Enums<"certificate_source">, string> = {
  portal: "Upload link",
  manual: "Added by your team",
}

const getSubcontractor = cache(async (id: string) => {
  const { org } = await requireOrg()
  if (!z.guid().safeParse(id).success) notFound()

  const supabase = await createClient()
  const { data, error } = await supabase
    .from("subcontractors")
    .select(
      `*, current_policies(*),
       certificates(id, created_at, file_name, source, status, reviewed_by)`
    )
    .eq("id", id)
    .eq("org_id", org.id)
    .order("created_at", { referencedTable: "certificates", ascending: false })
    .maybeSingle()
  if (error) throw new Error(`Could not load sub: ${error.message}`)
  if (!data) notFound()
  return data
})

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await getSubcontractor((await params).id)).company_name }
}

export default async function SubcontractorPage({ params }: Props) {
  const { org } = await requireOrg()
  const sub = await getSubcontractor((await params).id)
  const templates = await listTemplates(org.id)

  const archived = sub.archived_at !== null
  const template = pickTemplate(templates, sub.requirement_template_id)
  const compliance = computeCompliance(
    template,
    sub.current_policies,
    todayIso()
  )
  const reviewers = await getUserEmails(
    sub.certificates.flatMap((certificate) => certificate.reviewed_by ?? [])
  )
  const requirements = template ? describeRequirements(template, org.name) : []

  return (
    <div className="grid grid-cols-1 gap-6">
      <div className="grid gap-3">
        <Link
          href="/dashboard"
          className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Dashboard
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-semibold wrap-anywhere">
            {sub.company_name}
          </h1>
          {archived ? (
            <Badge variant="secondary">Archived</Badge>
          ) : (
            <StatusBadge status={compliance.status} />
          )}
          <div className="flex flex-wrap items-start gap-2 sm:ml-auto">
            {!archived && (
              <>
                <SendRequestButton subId={sub.id} label="Send upload request" />
                <ManualUploadDialog
                  subId={sub.id}
                  companyName={sub.company_name}
                />
              </>
            )}
            <SubcontractorDialog sub={sub} templates={templates}>
              <Button variant="outline">Edit</Button>
            </SubcontractorDialog>
            <ArchiveButton
              subId={sub.id}
              companyName={sub.company_name}
              archived={archived}
            />
          </div>
        </div>
        {!archived && compliance.issues.length > 0 && (
          <ul className="list-disc pl-5 text-sm text-muted-foreground">
            {compliance.issues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        )}
        {!archived && !isEmailConfigured() && (
          <div className="grid gap-2 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm">
            <p>
              Email is not set up, so requests are not delivered. Copy a link
              and share it yourself.
            </p>
            <CopyLinkButton subId={sub.id} />
          </div>
        )}
      </div>

      <div className="grid items-start gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Contact</h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              <dt className="text-muted-foreground">Name</dt>
              <dd className="wrap-anywhere">{sub.contact_name ?? "—"}</dd>
              <dt className="text-muted-foreground">Email</dt>
              <dd className="wrap-anywhere">
                <a
                  className="hover:underline"
                  href={`mailto:${sub.contact_email}`}
                >
                  {sub.contact_email}
                </a>
              </dd>
              <dt className="text-muted-foreground">Phone</dt>
              <dd className="wrap-anywhere">{sub.contact_phone ?? "—"}</dd>
              <dt className="text-muted-foreground">Trade</dt>
              <dd className="wrap-anywhere">{sub.trade ?? "—"}</dd>
            </dl>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Insurance requirements</h2>
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm">
            <TemplatePicker
              subId={sub.id}
              templateId={sub.requirement_template_id}
              templates={templates}
            />
            {requirements.length > 0 ? (
              <ul className="grid gap-1">
                {requirements.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground">No insurance required.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <section className="grid grid-cols-1 gap-3">
        <h2 className="font-medium">Current coverage</h2>
        <PolicyTable
          policies={sub.current_policies}
          failures={compliance.failures}
          emptyText="Policies appear here once a certificate is approved."
        />
      </section>

      <section className="grid grid-cols-1 gap-3">
        <h2 className="font-medium">Certificate history</h2>
        {sub.certificates.some(
          (certificate) =>
            certificate.status === "processing" &&
            !isStuck(certificate.created_at)
        ) && <AutoRefresh />}
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Received</TableHead>
                <TableHead>File</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Reviewer</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sub.certificates.map((certificate) => (
                <TableRow key={certificate.id}>
                  <TableCell>
                    {formatTimestamp(certificate.created_at)}
                  </TableCell>
                  <TableCell className="max-w-64 truncate">
                    {certificate.file_name ?? "—"}
                  </TableCell>
                  <TableCell>
                    {CERTIFICATE_SOURCE[certificate.source]}
                  </TableCell>
                  <TableCell>
                    {CERTIFICATE_STATUS[certificate.status]}
                  </TableCell>
                  <TableCell>
                    {(certificate.reviewed_by &&
                      reviewers.get(certificate.reviewed_by)) ??
                      "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/review/${certificate.id}`}>
                        {certificate.status === "pending_review"
                          ? "Review"
                          : "View"}
                        <span className="sr-only">
                          {" "}
                          {certificate.file_name}
                        </span>
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {sub.certificates.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-8 text-center text-muted-foreground"
                  >
                    No certificates yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </section>

      <ActivityTimeline subId={sub.id} orgId={org.id} />
    </div>
  )
}
