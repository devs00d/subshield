import Link from "next/link"

import { Button } from "@/components/ui/button"

export function TrialButton({
  variant,
}: Pick<React.ComponentProps<typeof Button>, "variant">) {
  return (
    <Button
      asChild
      variant={variant}
      className="h-12 px-6 text-base duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:ring-4 hover:shadow-blue-500/25 hover:ring-blue-400/30 active:translate-y-0"
    >
      <Link href="/login">Start 14-day free trial</Link>
    </Button>
  )
}
