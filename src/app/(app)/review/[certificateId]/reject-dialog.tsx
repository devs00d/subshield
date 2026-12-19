"use client"

import { useState, useTransition } from "react"

import { rejectCertificate, type ReviewResult } from "@/app/(app)/review/actions"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

export function RejectDialog({
  certificateId,
  companyName,
  suggestedReason,
  open,
  onOpenChange,
  onDone,
}: {
  certificateId: string
  companyName: string
  suggestedReason: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onDone: (next: string) => void
}) {
  const [result, setResult] = useState<ReviewResult>()
  const [pending, startTransition] = useTransition()
  const saved = result && "next" in result ? result : null

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const reason = String(new FormData(event.currentTarget).get("reason"))
    startTransition(async () => {
      const next = await rejectCertificate(certificateId, reason)
      setResult(next)
      if ("next" in next && !next.notice) onDone(next.next)
    })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        // Once saved, closing the dialog in any way moves on.
        if (saved) onDone(saved.next)
        else if (!pending) onOpenChange(next)
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {saved ? "Certificate rejected" : "Reject this certificate?"}
          </DialogTitle>
          <DialogDescription className="wrap-anywhere">
            {saved
              ? saved.notice
              : `${companyName} gets an email with your reason and a new upload link.`}
          </DialogDescription>
        </DialogHeader>
        {saved ? (
          <DialogFooter>
            <Button onClick={() => onDone(saved.next)}>Continue</Button>
          </DialogFooter>
        ) : (
          <form onSubmit={handleSubmit} className="grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="reason">Reason</Label>
              <Textarea
                id="reason"
                name="reason"
                maxLength={1000}
                defaultValue={suggestedReason}
                required
                autoFocus
              />
            </div>
            {result && "error" in result && (
              <p role="alert" className="text-sm text-destructive">
                {result.error}
              </p>
            )}
            <DialogFooter>
              <Button type="submit" variant="destructive" disabled={pending}>
                {pending ? "Rejecting…" : "Reject certificate"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
