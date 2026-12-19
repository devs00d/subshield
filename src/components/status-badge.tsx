import { Badge } from "@/components/ui/badge"
import type { ComplianceStatus } from "@/lib/compliance"
import { cn } from "@/lib/utils"

const RED = "bg-red-100 text-red-800"

const STATUS: Record<ComplianceStatus, { label: string; className: string }> = {
  compliant: { label: "Compliant", className: "bg-green-100 text-green-800" },
  expiring: { label: "Expiring", className: "bg-amber-100 text-amber-900" },
  expired: { label: "Expired", className: RED },
  non_compliant: { label: "Non-compliant", className: RED },
  missing: { label: "Missing", className: RED },
}

export function StatusBadge({ status }: { status: ComplianceStatus }) {
  const { label, className } = STATUS[status]
  return (
    // The key replays the animation when the status changes.
    <Badge
      key={status}
      className={cn("animate-in duration-300 fade-in-0 zoom-in-90", className)}
    >
      {label}
    </Badge>
  )
}
