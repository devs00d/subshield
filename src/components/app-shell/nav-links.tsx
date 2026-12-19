"use client"

import { ClipboardCheck, LayoutDashboard, Settings } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

const LINKS = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    paths: ["/dashboard", "/subs"],
  },
  {
    href: "/review",
    label: "Review queue",
    icon: ClipboardCheck,
    paths: ["/review"],
  },
  {
    href: "/settings",
    label: "Settings",
    icon: Settings,
    paths: ["/settings"],
  },
]

export function NavLinks({
  reviewCount,
  onNavigate,
}: {
  reviewCount: number
  onNavigate?: () => void
}) {
  const pathname = usePathname()

  return (
    <nav aria-label="Main" className="grid gap-1">
      {LINKS.map(({ href, label, icon: Icon, paths }) => {
        const active = paths.some(
          (path) => pathname === path || pathname.startsWith(`${path}/`)
        )
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-md px-2.5 py-2 text-sm text-sidebar-foreground/70 transition-colors outline-none hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring",
              active &&
                "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
            )}
          >
            <Icon className="size-4" aria-hidden />
            {label}
            {href === "/review" && reviewCount > 0 && (
              <Badge className="ml-auto tabular-nums">
                {reviewCount}
                <span className="sr-only"> waiting for review</span>
              </Badge>
            )}
          </Link>
        )
      })}
    </nav>
  )
}
