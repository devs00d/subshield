import type { Metadata } from "next"
import Link from "next/link"

import { AutoRefresh } from "@/components/auto-refresh"
import { RetryExtractionButton } from "@/components/retry-extraction-button"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { requireOrg } from "@/lib/auth"
import { listReviewQueue } from "@/lib/data"
import { isStuck } from "@/lib/extraction-status"
import { formatTimestamp } from "@/lib/format"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Review queue" }

/** "Read again" runs extraction inside a server action on this page. */
export const maxDuration = 300

export default async function ReviewQueuePage() {
  const { org } = await requireOrg()
  const supabase = await createClient()
  const [queue, processing] = await Promise.all([
    listReviewQueue(org.id),
    supabase
      .from("certificates")
      .select("id, created_at, file_name, sub:subcontractors!inner(company_name)")
      .eq("org_id", org.id)
      .eq("status", "processing")
      .order("created_at"),
  ])
  if (processing.error) {
    throw new Error(`Could not load certificates: ${processing.error.message}`)
  }
  const reading = processing.data

  return (
    <div className="grid grid-cols-1 gap-6">
      <h1 className="text-xl font-semibold">Review queue</h1>

      {queue.length > 0 ? (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Company</TableHead>
                <TableHead>File</TableHead>
                <TableHead>Received</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {queue.map((certificate) => (
                <TableRow key={certificate.id}>
                  <TableCell className="max-w-64 truncate font-medium">
                    {certificate.sub.company_name}
                  </TableCell>
                  <TableCell className="max-w-64 truncate">
                    {certificate.file_name ?? "—"}
                  </TableCell>
                  <TableCell>
                    {formatTimestamp(certificate.created_at)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button asChild size="sm">
                      <Link href={`/review/${certificate.id}`}>
                        Review
                        <span className="sr-only">
                          {" "}
                          {certificate.sub.company_name}
                        </span>
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed px-6 py-16 text-center">
          <h2 className="font-medium">Nothing to review</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Certificates uploaded by subcontractors wait here for your approval.
          </p>
        </div>
      )}

      {reading.length > 0 && (
        <section className="grid grid-cols-1 gap-3">
          <h2 className="font-medium">Being read</h2>
          <ul className="divide-y rounded-lg border text-sm">
            {reading.map((certificate) => (
              <li
                key={certificate.id}
                className="flex min-h-11 items-center justify-between gap-3 px-3 py-2"
              >
                <span className="min-w-0 truncate">
                  {certificate.sub.company_name}
                  <span className="text-muted-foreground">
                    {" "}
                    {certificate.file_name}
                  </span>
                </span>
                {isStuck(certificate.created_at) ? (
                  <RetryExtractionButton certificateId={certificate.id} />
                ) : (
                  <span className="shrink-0 text-muted-foreground">
                    Reading…
                  </span>
                )}
              </li>
            ))}
          </ul>
          {reading.some((item) => !isStuck(item.created_at)) && <AutoRefresh />}
        </section>
      )}
    </div>
  )
}
