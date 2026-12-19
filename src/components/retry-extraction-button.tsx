"use client"

import { useTransition } from "react"

import { retryExtraction } from "@/app/(app)/review/actions"
import { toastError } from "@/components/toaster"
import { Button } from "@/components/ui/button"

export function RetryExtractionButton({
  certificateId,
}: {
  certificateId: string
}) {
  const [pending, startTransition] = useTransition()

  return (
    <Button
      variant="outline"
      size="sm"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const { error } = await retryExtraction(certificateId)
          if (error) toastError(error)
        })
      }
    >
      {pending ? "Reading…" : "Read again"}
    </Button>
  )
}
