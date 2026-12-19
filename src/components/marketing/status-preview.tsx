"use client"

import { useState } from "react"

import { StatusBadge } from "@/components/status-badge"
import type { ComplianceStatus } from "@/lib/compliance"
import { cn } from "@/lib/utils"

/** Made-up companies. Relative dates never look stale. */
const EXAMPLES: {
  status: ComplianceStatus
  label: string
  dot: string
  name: string
  trade: string
  /** The first policy is the one that decides the status. */
  policies: { name: string; limit: string; expiry: string }[]
  activity: { event: string; when: string }[]
}[] = [
  {
    status: "compliant",
    label: "Compliant",
    dot: "bg-green-500",
    name: "Summit Electric",
    trade: "Electrical",
    policies: [
      { name: "General liability", limit: "$1,000,000", expiry: "In 8 months" },
      { name: "Auto liability", limit: "$1,000,000", expiry: "In 8 months" },
      { name: "Workers' comp", limit: "$500,000", expiry: "In 10 months" },
    ],
    activity: [
      { event: "Certificate approved", when: "4 months ago" },
      { event: "Certificate uploaded", when: "4 months ago" },
      { event: "Upload link sent", when: "4 months ago" },
    ],
  },
  {
    status: "expiring",
    label: "Expiring Soon",
    dot: "bg-amber-500",
    name: "Precision Drywall",
    trade: "Drywall",
    policies: [
      { name: "General liability", limit: "$1,000,000", expiry: "In 5 days" },
      { name: "Auto liability", limit: "$1,000,000", expiry: "In 3 months" },
      { name: "Workers' comp", limit: "$500,000", expiry: "In 6 months" },
    ],
    activity: [
      { event: "7-day reminder sent", when: "2 days ago" },
      { event: "30-day reminder sent", when: "25 days ago" },
      { event: "Certificate approved", when: "11 months ago" },
    ],
  },
  {
    status: "expired",
    label: "Expired",
    dot: "bg-red-500",
    name: "Ironworks Fabrication",
    trade: "Steel",
    policies: [
      { name: "General liability", limit: "$1,000,000", expiry: "12 days ago" },
      { name: "Auto liability", limit: "$1,000,000", expiry: "In 2 months" },
      { name: "Workers' comp", limit: "$500,000", expiry: "In 4 months" },
    ],
    activity: [
      { event: "Expired notice sent", when: "12 days ago" },
      { event: "7-day reminder sent", when: "19 days ago" },
      { event: "30-day reminder sent", when: "42 days ago" },
    ],
  },
]

const ALERT: Partial<Record<ComplianceStatus, string>> = {
  expiring: "font-medium text-amber-800",
  expired: "font-medium text-red-700",
}

export function StatusPreview() {
  const [selected, setSelected] = useState<ComplianceStatus>("compliant")

  return (
    <div className="overflow-hidden rounded-xl border bg-background text-sm text-foreground shadow-xl md:grid md:grid-cols-[17rem_1fr]">
      <div
        role="group"
        aria-label="Example subcontractors"
        className="grid grid-cols-3 gap-2 border-b bg-muted/50 p-2 sm:p-3 md:grid-cols-1 md:content-start md:border-r md:border-b-0"
      >
        {EXAMPLES.map(({ status, label, dot, name }) => (
          <button
            key={status}
            type="button"
            aria-pressed={selected === status}
            onClick={() => setSelected(status)}
            className={cn(
              "flex min-h-12 items-center justify-center gap-2 rounded-lg border border-transparent px-2 py-2 text-left transition duration-200 outline-none hover:bg-background focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.98] md:justify-start md:px-4 md:py-3",
              selected === status &&
                "border-blue-300 bg-background shadow-sm shadow-blue-500/20"
            )}
          >
            <span
              aria-hidden
              className={cn("size-2 shrink-0 rounded-full", dot)}
            />
            <span className="min-w-0">
              <span className="block text-xs font-medium sm:text-sm">
                {label}
              </span>
              <span className="hidden truncate text-muted-foreground md:block">
                {name}
              </span>
            </span>
          </button>
        ))}
      </div>

      {/* All examples share one grid cell, so switching never changes the height. */}
      <div className="grid">
        {EXAMPLES.map((example) => {
          const active = selected === example.status
          return (
            <div
              key={example.status}
              className={cn(
                "col-start-1 row-start-1 grid content-start gap-5 p-4 sm:p-6",
                active
                  ? "animate-in duration-300 fade-in-0 slide-in-from-bottom-2"
                  : "invisible"
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-base font-medium">{example.name}</p>
                  <p className="text-muted-foreground">{example.trade}</p>
                </div>
                <StatusBadge status={example.status} />
              </div>
              <ul className="divide-y rounded-lg border">
                <li
                  aria-hidden
                  className="grid grid-cols-[1fr_auto] gap-x-4 px-3 py-2 text-xs text-muted-foreground sm:grid-cols-[2fr_1fr_1fr]"
                >
                  <span>Policy</span>
                  <span className="hidden sm:block">Limit</span>
                  <span className="text-right">Expiry</span>
                </li>
                {example.policies.map((policy, index) => (
                  <li
                    key={policy.name}
                    className="grid grid-cols-[1fr_auto] gap-x-4 px-3 py-2.5 sm:grid-cols-[2fr_1fr_1fr]"
                  >
                    <span>{policy.name}</span>
                    <span className="hidden text-muted-foreground tabular-nums sm:block">
                      {policy.limit}
                    </span>
                    <span
                      className={cn(
                        "text-right",
                        index === 0 && ALERT[example.status]
                      )}
                    >
                      {policy.expiry}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="grid gap-2">
                <p className="font-medium">Activity</p>
                <ul className="grid gap-1.5 text-muted-foreground">
                  {example.activity.map(({ event, when }) => (
                    <li key={event} className="flex justify-between gap-4">
                      <span>{event}</span>
                      <span>{when}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
