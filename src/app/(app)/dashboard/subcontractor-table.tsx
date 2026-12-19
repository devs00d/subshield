"use client"

import { ArrowDown, ArrowUp, Search } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { SendRequestButton } from "@/components/send-request-button"
import { StatusBadge } from "@/components/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { ComplianceStatus } from "@/lib/compliance"
import { formatDate, formatTimestamp } from "@/lib/format"
import { cn } from "@/lib/utils"

export type SubcontractorRow = {
  id: string
  companyName: string
  trade: string | null
  status: ComplianceStatus
  nextExpiry: string | null
  lastRequestAt: string | null
  archived: boolean
}

type CardFilter = "compliant" | "expiring" | "failing" | "missing"
type Filter = "all" | CardFilter | "archived"

const CARDS: {
  filter: CardFilter
  label: string
  statuses: ComplianceStatus[]
}[] = [
  { filter: "compliant", label: "Compliant", statuses: ["compliant"] },
  { filter: "expiring", label: "Expiring in 30 days", statuses: ["expiring"] },
  {
    filter: "failing",
    label: "Expired / Non-compliant",
    statuses: ["expired", "non_compliant"],
  },
  { filter: "missing", label: "Missing", statuses: ["missing"] },
]

function matches(row: SubcontractorRow, filter: Filter) {
  if (filter === "archived") return row.archived
  if (row.archived) return false
  if (filter === "all") return true
  return CARDS.some(
    (card) => card.filter === filter && card.statuses.includes(row.status)
  )
}

/** Subs without an expiry date always go last. */
function compareExpiry(
  a: SubcontractorRow,
  b: SubcontractorRow,
  ascending: boolean
) {
  if (a.nextExpiry !== b.nextExpiry) {
    if (!a.nextExpiry) return 1
    if (!b.nextExpiry) return -1
    return (a.nextExpiry < b.nextExpiry ? -1 : 1) * (ascending ? 1 : -1)
  }
  return a.companyName.localeCompare(b.companyName, "en-US")
}

export function SubcontractorTable({ rows }: { rows: SubcontractorRow[] }) {
  const [filter, setFilter] = useState<Filter>("all")
  const [search, setSearch] = useState("")
  const [ascending, setAscending] = useState(true)

  const query = search.trim().toLowerCase()
  const visible = rows
    .filter(
      (row) =>
        matches(row, filter) && row.companyName.toLowerCase().includes(query)
    )
    .sort((a, b) => compareExpiry(a, b, ascending))

  const SortIcon = ascending ? ArrowUp : ArrowDown

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {CARDS.map((card) => {
          const active = filter === card.filter
          return (
            <button
              key={card.filter}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(active ? "all" : card.filter)}
              className={cn(
                "rounded-lg border bg-card p-4 text-left transition duration-200 outline-none hover:-translate-y-0.5 hover:border-foreground/30 hover:shadow-md active:translate-y-0 active:scale-[0.98] focus-visible:ring-3 focus-visible:ring-ring/50",
                active && "border-foreground bg-muted/50"
              )}
            >
              <div className="text-sm text-muted-foreground">{card.label}</div>
              <div className="mt-1 text-2xl font-semibold tabular-nums">
                {rows.filter((row) => matches(row, card.filter)).length}
              </div>
            </button>
          )
        })}
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            aria-label="Search by company name"
            placeholder="Search by company"
            className="pl-8"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <NativeSelect
          aria-label="Filter by status"
          value={filter}
          onChange={(event) => setFilter(event.target.value as Filter)}
        >
          <NativeSelectOption value="all">All active</NativeSelectOption>
          {CARDS.map((card) => (
            <NativeSelectOption key={card.filter} value={card.filter}>
              {card.label}
            </NativeSelectOption>
          ))}
          <NativeSelectOption value="archived">Archived</NativeSelectOption>
        </NativeSelect>
      </div>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Company</TableHead>
              <TableHead>Trade</TableHead>
              <TableHead>Status</TableHead>
              <TableHead aria-sort={ascending ? "ascending" : "descending"}>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  onClick={() => setAscending(!ascending)}
                >
                  Next expiry
                  <SortIcon className="size-3.5" aria-hidden />
                </button>
              </TableHead>
              <TableHead>Last request</TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="max-w-64 truncate font-medium">
                  {row.companyName}
                </TableCell>
                <TableCell className="max-w-40 truncate">
                  {row.trade ?? "—"}
                </TableCell>
                <TableCell>
                  {row.archived ? (
                    <Badge variant="secondary">Archived</Badge>
                  ) : (
                    <StatusBadge status={row.status} />
                  )}
                </TableCell>
                <TableCell>
                  {row.nextExpiry ? formatDate(row.nextExpiry) : "—"}
                </TableCell>
                <TableCell>
                  {row.lastRequestAt
                    ? formatTimestamp(row.lastRequestAt)
                    : "Never"}
                </TableCell>
                <TableCell>
                  <div className="flex items-start justify-end gap-2">
                    {!row.archived && (
                      <SendRequestButton
                        subId={row.id}
                        variant="outline"
                        size="sm"
                      />
                    )}
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/subs/${row.id}`}>
                        View
                        <span className="sr-only"> {row.companyName}</span>
                      </Link>
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {visible.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="py-10 text-center text-muted-foreground"
                >
                  No subcontractors match.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
