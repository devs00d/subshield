"use client"

import { useState, useTransition } from "react"

import {
  deleteTemplate,
  makeDefaultTemplate,
} from "@/app/(app)/settings/actions"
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

/** Actions for a template that is not the default. */
export function TemplateButtons({
  id,
  name,
  subCount,
}: {
  id: string
  name: string
  subCount: number
}) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string>()
  const [pending, startTransition] = useTransition()

  function run(action: typeof deleteTemplate) {
    setError(undefined)
    startTransition(async () => {
      const result = await action(id)
      if (result.error && !open) toastError(result.error)
      else if (result.error) setError(result.error)
      else setOpen(false)
    })
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={() => run(makeDefaultTemplate)}
      >
        Make default
        <span className="sr-only"> {name}</span>
      </Button>
      <AlertDialog
        open={open}
        onOpenChange={(next) => {
          setError(undefined)
          setOpen(next)
        }}
      >
        <AlertDialogTrigger asChild>
          <Button variant="outline" size="sm" disabled={pending}>
            Delete
            <span className="sr-only"> {name}</span>
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {name}?</AlertDialogTitle>
            <AlertDialogDescription>
              {subCount > 0 &&
                `${subCount === 1 ? "1 active subcontractor uses" : `${subCount} active subcontractors use`} this template and will switch to the company default, so their status may change. `}
              This can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <Button
              variant="destructive"
              onClick={() => run(deleteTemplate)}
              disabled={pending}
            >
              {pending ? "Deleting…" : "Delete"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
