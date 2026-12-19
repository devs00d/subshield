import Link from "next/link"

import { Button } from "@/components/ui/button"

export default function SubcontractorNotFound() {
  return (
    <div className="grid justify-items-center gap-4 py-16 text-center">
      <h1 className="text-lg font-semibold">Subcontractor not found</h1>
      <Button asChild variant="outline">
        <Link href="/dashboard">Back to dashboard</Link>
      </Button>
    </div>
  )
}
