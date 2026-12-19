import type { Metadata } from "next"

import { ImportDialog } from "@/app/(app)/dashboard/import-dialog"
import {
  SubcontractorTable,
  type SubcontractorRow,
} from "@/app/(app)/dashboard/subcontractor-table"
import { SubcontractorDialog } from "@/components/subcontractor-dialog"
import { Button } from "@/components/ui/button"
import { requireOrg } from "@/lib/auth"
import { computeCompliance } from "@/lib/compliance"
import { listSubcontractors, listTemplates } from "@/lib/data"
import { todayIso } from "@/lib/format"
import { pickTemplate } from "@/lib/requirements"
import { duplicateKey } from "@/lib/subcontractors"

export const metadata: Metadata = { title: "Dashboard" }

export default async function DashboardPage() {
  const { org } = await requireOrg()
  const [subs, templates] = await Promise.all([
    listSubcontractors(org.id),
    listTemplates(org.id),
  ])

  const today = todayIso()
  const rows = subs.map(
    (sub): SubcontractorRow => ({
      id: sub.id,
      companyName: sub.company_name,
      trade: sub.trade,
      status: computeCompliance(
        pickTemplate(templates, sub.requirement_template_id),
        sub.current_policies,
        today
      ).status,
      nextExpiry:
        sub.current_policies
          .flatMap((policy) => policy.expiration_date ?? [])
          .sort()[0] ?? null,
      lastRequestAt: sub.notifications[0]?.sent_at ?? null,
      archived: sub.archived_at !== null,
    })
  )

  return (
    <div className="grid grid-cols-1 gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Dashboard</h1>
        {/* Always mounted here, so the import result stays open after the first import. */}
        <div className="flex flex-wrap gap-2">
          <ImportDialog existingKeys={subs.map(duplicateKey)}>
            <Button variant="outline">Import CSV</Button>
          </ImportDialog>
          <SubcontractorDialog templates={templates}>
            <Button>Add subcontractor</Button>
          </SubcontractorDialog>
        </div>
      </div>
      {rows.length > 0 ? (
        <SubcontractorTable rows={rows} />
      ) : (
        <div className="rounded-lg border border-dashed px-6 py-16 text-center">
          <h2 className="font-medium">Add your first subcontractor</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Use the buttons above to add one, or to import a list from a
            spreadsheet.
          </p>
        </div>
      )}
    </div>
  )
}
