import type { Metadata } from "next"

import { BillingCard } from "@/app/(app)/settings/billing-card"
import { OrganizationForm } from "@/app/(app)/settings/organization-form"
import { TemplateButtons } from "@/app/(app)/settings/template-buttons"
import { TemplateDialog } from "@/app/(app)/settings/template-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { requireOrg } from "@/lib/auth"
import { countTemplateUse, listTemplates } from "@/lib/data"
import { describeRequirements } from "@/lib/requirements"

export const metadata: Metadata = { title: "Settings" }

export default async function SettingsPage() {
  const { org, canManage } = await requireOrg()
  const [templates, { assigned, unassigned }] = await Promise.all([
    listTemplates(org.id),
    countTemplateUse(org.id),
  ])

  return (
    <div className="grid grid-cols-1 gap-8">
      <h1 className="text-xl font-semibold">Settings</h1>
      <section className="grid grid-cols-1 gap-4">
        <h2 className="font-medium">Company</h2>
        <OrganizationForm org={org} disabled={!canManage} />
      </section>
      <section className="grid grid-cols-1 gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-medium">Requirement templates</h2>
            <p className="text-sm text-muted-foreground">
              The insurance a subcontractor must carry. The default applies to
              everyone without a template of their own.
            </p>
          </div>
          <TemplateDialog>
            <Button>Add template</Button>
          </TemplateDialog>
        </div>
        <div className="grid items-start gap-4 md:grid-cols-2">
          {templates.map((template) => {
            const requirements = describeRequirements(template, org.name)
            const ownCount = assigned.get(template.id) ?? 0
            const count = ownCount + (template.is_default ? unassigned : 0)
            return (
              <Card key={template.id}>
                <CardHeader>
                  <CardTitle className="flex flex-wrap items-center gap-2">
                    <h3 className="wrap-anywhere">{template.name}</h3>
                    {template.is_default && (
                      <Badge variant="secondary">Default</Badge>
                    )}
                  </CardTitle>
                  <CardDescription>
                    {count === 1
                      ? "Used by 1 active subcontractor"
                      : `Used by ${count} active subcontractors`}
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4">
                  {requirements.length > 0 ? (
                    <ul className="grid gap-1">
                      {requirements.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted-foreground">
                      No insurance required.
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <TemplateDialog template={template}>
                      <Button variant="outline" size="sm">
                        Edit
                        <span className="sr-only"> {template.name}</span>
                      </Button>
                    </TemplateDialog>
                    {!template.is_default && (
                      <TemplateButtons
                        id={template.id}
                        name={template.name}
                        subCount={ownCount}
                      />
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </section>
      <section id="billing" className="grid scroll-mt-20 grid-cols-1 gap-4">
        <h2 className="font-medium">Billing</h2>
        <BillingCard org={org} canManage={canManage} />
      </section>
    </div>
  )
}
