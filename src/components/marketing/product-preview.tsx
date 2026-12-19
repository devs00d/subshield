import { StatusBadge } from "@/components/status-badge"
import type { ComplianceStatus } from "@/lib/compliance"
import { cn } from "@/lib/utils"

/** Illustrations of the app with made-up companies. Relative dates never look stale. */
const SUBS: {
  name: string
  trade: string
  status: ComplianceStatus
  expiry: string
  activity: string
}[] = [
  {
    name: "Ironworks Fabrication",
    trade: "Steel",
    status: "expired",
    expiry: "12 days ago",
    activity: "Expired notice sent",
  },
  {
    name: "Precision Drywall",
    trade: "Drywall",
    status: "expiring",
    expiry: "In 5 days",
    activity: "7-day reminder sent",
  },
  {
    name: "Evergreen Landscaping",
    trade: "Landscaping",
    status: "expiring",
    expiry: "In 24 days",
    activity: "30-day reminder sent",
  },
  {
    name: "Summit Electric",
    trade: "Electrical",
    status: "compliant",
    expiry: "In 8 months",
    activity: "Certificate approved",
  },
  {
    name: "Cornerstone Masonry",
    trade: "Masonry",
    status: "compliant",
    expiry: "In 10 months",
    activity: "Certificate approved",
  },
]

export function DashboardPreview() {
  return (
    <div
      role="img"
      aria-label="Example dashboard: five subcontractors, each marked Compliant, Expiring or Expired, with the next expiry date and the last reminder sent."
      className="overflow-hidden rounded-xl border bg-background text-sm text-foreground shadow-xl"
    >
      <div className="grid grid-cols-[1fr_auto] gap-x-6 border-b bg-muted/50 px-4 py-2.5 text-xs text-muted-foreground sm:grid-cols-[2fr_1fr_1fr_1.5fr] sm:px-6">
        <span>Subcontractor</span>
        <span>Status</span>
        <span className="hidden sm:block">Next expiry</span>
        <span className="hidden sm:block">Last activity</span>
      </div>
      {SUBS.map((sub) => (
        <div
          key={sub.name}
          className="grid grid-cols-[1fr_auto] items-center gap-x-6 border-b px-4 py-3 last:border-b-0 sm:grid-cols-[2fr_1fr_1fr_1.5fr] sm:px-6"
        >
          <span className="min-w-0">
            <span className="block truncate font-medium">{sub.name}</span>
            <span className="text-muted-foreground">{sub.trade}</span>
          </span>
          <StatusBadge status={sub.status} />
          <span className="hidden sm:block">{sub.expiry}</span>
          <span className="hidden text-muted-foreground sm:block">
            {sub.activity}
          </span>
        </div>
      ))}
    </div>
  )
}

const FIELDS = [
  { label: "Insurer", value: "Hartford Fire Insurance", hint: null },
  { label: "Expiration date", value: "In 7 months", hint: null },
  {
    label: "Each occurrence",
    value: "$500,000",
    hint: "Required: $1,000,000 or more",
  },
  { label: "Additional insured", value: "Yes", hint: null },
]

export function ReviewPreview() {
  return (
    <div
      role="img"
      aria-label="Example review screen: the uploaded certificate on the left, and the values read from it on the right. The $500,000 limit is flagged because $1,000,000 is required."
      className="grid overflow-hidden rounded-xl border text-sm shadow-xl md:grid-cols-2"
    >
      <div className="bg-muted p-4 sm:p-8">
        <div className="grid gap-4 bg-white p-4 text-xs text-neutral-900 shadow-sm sm:p-6">
          <p className="border-b-2 border-neutral-900 pb-2 font-semibold">
            Certificate of Liability Insurance
          </p>
          <div className="grid grid-cols-2 gap-4">
            <p>
              <span className="block text-neutral-500">Insured</span>
              Lakeside Roofing LLC
            </p>
            <p>
              <span className="block text-neutral-500">Insurer A</span>
              Hartford Fire Insurance
            </p>
          </div>
          <div className="border border-neutral-400">
            <p className="border-b border-neutral-400 px-2 py-1 font-medium">
              Commercial General Liability
            </p>
            <p className="flex justify-between bg-red-100 px-2 py-1">
              <span>Each occurrence</span>
              <span className="tabular-nums">$500,000</span>
            </p>
            <p className="flex justify-between border-t border-neutral-300 px-2 py-1">
              <span>General aggregate</span>
              <span className="tabular-nums">$2,000,000</span>
            </p>
            <p className="flex justify-between border-t border-neutral-300 px-2 py-1">
              <span>Additional insured</span>
              <span>Y</span>
            </p>
          </div>
          <div className="grid gap-1.5">
            <span className="h-1.5 w-full bg-neutral-200" />
            <span className="h-1.5 w-11/12 bg-neutral-200" />
            <span className="h-1.5 w-2/3 bg-neutral-200" />
          </div>
        </div>
      </div>
      <div className="grid content-start gap-4 bg-background p-4 sm:p-8">
        <p className="font-medium">Lakeside Roofing: General Liability</p>
        {FIELDS.map(({ label, value, hint }) => (
          <div key={label} className="grid gap-1">
            <span className="text-xs text-muted-foreground">{label}</span>
            <span
              className={cn(
                "rounded-lg border px-2.5 py-1.5",
                hint && "border-destructive"
              )}
            >
              {value}
            </span>
            {hint && <span className="text-xs text-destructive">{hint}</span>}
          </div>
        ))}
        <div className="flex items-center gap-2 border-t pt-4">
          After approval: <StatusBadge status="non_compliant" />
        </div>
      </div>
    </div>
  )
}
