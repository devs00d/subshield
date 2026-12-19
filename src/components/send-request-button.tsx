"use client"

import { useState, useTransition } from "react"

import { sendUploadRequest } from "@/app/(app)/subs/request-actions"
import { toastError } from "@/components/toaster"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** Emails a fresh upload link and confirms it under the button. */
export function SendRequestButton({
  subId,
  label = "Send request",
  className,
  ...props
}: { subId: string; label?: string } & Pick<
  React.ComponentProps<typeof Button>,
  "variant" | "size" | "className"
>) {
  const [message, setMessage] = useState<string>()
  const [pending, startTransition] = useTransition()

  return (
    <div className={cn("grid gap-1", className)}>
      <Button
        {...props}
        disabled={pending}
        onClick={() => {
          setMessage(undefined)
          startTransition(async () => {
            const next = await sendUploadRequest(subId)
            if ("error" in next) toastError(next.error)
            else setMessage(next.message)
          })
        }}
      >
        {pending ? "Sending…" : label}
      </Button>
      {message && (
        <p
          role="status"
          className="max-w-56 text-xs whitespace-normal wrap-anywhere text-muted-foreground"
        >
          {message}
        </p>
      )}
    </div>
  )
}
