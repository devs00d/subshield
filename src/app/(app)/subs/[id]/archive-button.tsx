"use client"

import { useState, useTransition } from "react"

import { setArchived } from "@/app/(app)/subs/actions"
import { toastError } from "@/components/toaster"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"

export function ArchiveButton({
  subId,
  companyName,
  archived,
}: {
  subId: string
  companyName: string
  archived: boolean
}) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string>()
  const [pending, startTransition] = useTransition()

  function save() {
    setError(undefined)
    startTransition(async () => {
      const result = await setArchived(subId, !archived)
      if (result.error && archived) toastError(result.error)
      else if (result.error) setError(result.error)
      else setOpen(false)
    })
  }

  if (archived) {
    return (
      <Button variant="outline" onClick={save} disabled={pending}>
        {pending ? "Restoring…" : "Restore"}
      </Button>
    )
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="outline">Archive</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Archive {companyName}?</AlertDialogTitle>
          <AlertDialogDescription>
            They leave your active list and stop getting reminders. Their
            history is kept, and you can restore them at any time.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <Button onClick={save} disabled={pending}>
            {pending ? "Archiving…" : "Archive"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
