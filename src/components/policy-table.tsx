import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { Failure } from "@/lib/compliance"
import { formatDate, formatMoney } from "@/lib/format"
import { COVERAGE_LABELS } from "@/lib/requirements"
import type { Tables } from "@/lib/supabase/database.types"
import { cn } from "@/lib/utils"

const yesNo = (value: boolean | null) =>
  value === null ? "Unknown" : value ? "Yes" : "No"
const money = (value: number | null) =>
  value === null ? "—" : formatMoney(value)

/** Read-only policies. Values listed in `failures` are shown in red. */
export function PolicyTable({
  policies,
  failures = [],
  emptyText,
}: {
  policies: Tables<"current_policies">[]
  failures?: Failure[]
  emptyText: string
}) {
  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Coverage</TableHead>
            <TableHead>Insurer</TableHead>
            <TableHead>Policy #</TableHead>
            <TableHead className="text-right">Each occurrence</TableHead>
            <TableHead className="text-right">Aggregate</TableHead>
            <TableHead>Additional insured</TableHead>
            <TableHead>Waiver of subrogation</TableHead>
            <TableHead>Expires</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {policies.map((policy) => {
            const red = (field: Failure["field"]) =>
              failures.some(
                (failure) =>
                  failure.coverage === policy.coverage_type &&
                  failure.field === field
              ) && "font-medium text-destructive"
            return (
              <TableRow key={policy.id}>
                <TableCell>
                  {COVERAGE_LABELS[policy.coverage_type ?? "other"]}
                </TableCell>
                <TableCell>{policy.insurer_name ?? "—"}</TableCell>
                <TableCell>{policy.policy_number ?? "—"}</TableCell>
                <TableCell
                  className={cn(
                    "text-right tabular-nums",
                    red("each_occurrence")
                  )}
                >
                  {money(policy.each_occurrence)}
                </TableCell>
                <TableCell
                  className={cn("text-right tabular-nums", red("aggregate"))}
                >
                  {money(policy.aggregate)}
                </TableCell>
                <TableCell className={cn(red("additional_insured"))}>
                  {yesNo(policy.additional_insured)}
                </TableCell>
                <TableCell className={cn(red("waiver_of_subrogation"))}>
                  {yesNo(policy.waiver_of_subrogation)}
                </TableCell>
                <TableCell className={cn(red("expiration_date"))}>
                  {policy.expiration_date
                    ? formatDate(policy.expiration_date)
                    : "—"}
                </TableCell>
              </TableRow>
            )
          })}
          {policies.length === 0 && (
            <TableRow>
              <TableCell
                colSpan={8}
                className="py-8 text-center text-muted-foreground"
              >
                {emptyText}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  )
}
