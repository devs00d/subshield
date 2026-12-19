import { ShieldCheck } from "lucide-react"

import { APP_NAME } from "@/lib/site"
import { cn } from "@/lib/utils"

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2 font-semibold", className)}>
      <ShieldCheck className="size-5" aria-hidden />
      {APP_NAME}
    </span>
  )
}
