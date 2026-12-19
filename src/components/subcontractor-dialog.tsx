"use client"

import { useState, useTransition } from "react"

import { saveSubcontractor, type ActionResult } from "@/app/(app)/subs/actions"
import {
  sendUploadRequest,
  type RequestResult,
} from "@/app/(app)/subs/request-actions"
import { TemplateSelect, type TemplateOption } from "@/components/template-select"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { SubcontractorField } from "@/lib/subcontractors"
import type { Tables } from "@/lib/supabase/database.types"

const FIELDS: {
  name: Exclude<SubcontractorField, "requirement_template_id">
  label: string
  type?: string
  required?: boolean
}[] = [
  { name: "company_name", label: "Company", required: true },
  { name: "trade", label: "Trade" },
  { name: "contact_name", label: "Contact name" },
  { name: "contact_email", label: "Email", type: "email", required: true },
  { name: "contact_phone", label: "Phone", type: "tel" },
]

/** Adds a subcontractor, or edits `sub` when it is given. `children` is the trigger button. */
export function SubcontractorDialog({
  sub,
  templates,
  children,
}: {
  sub?: Pick<Tables<"subcontractors">, SubcontractorField | "id">
  templates: TemplateOption[]
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {sub ? "Edit subcontractor" : "Add subcontractor"}
          </DialogTitle>
          <DialogDescription>
            Certificate requests and reminders go to this email address.
          </DialogDescription>
        </DialogHeader>
        <SubcontractorForm
          sub={sub}
          templates={templates}
          onSaved={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}

function SubcontractorForm({
  sub,
  templates,
  onSaved,
}: {
  sub?: Pick<Tables<"subcontractors">, SubcontractorField | "id">
  templates: TemplateOption[]
  onSaved: () => void
}) {
  const [result, setResult] = useState<ActionResult>({})
  const [request, setRequest] = useState<RequestResult>()
  const [pending, startTransition] = useTransition()

  // onSubmit rather than `action`, which would clear the fields after an error.
  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    startTransition(async () => {
      const next = await saveSubcontractor(sub?.id ?? null, formData)
      if (next.error || next.fieldErrors) {
        setResult(next)
      } else if (next.createdId && formData.has("send_request")) {
        setRequest(await sendUploadRequest(next.createdId))
      } else {
        onSaved()
      }
    })
  }

  // The sub is saved by now, so a failed email must not look like a failed save.
  if (request) {
    return (
      <>
        <div role="status" className="grid gap-1 wrap-anywhere">
          <p>Subcontractor added.</p>
          {"error" in request ? (
            <p className="text-destructive">
              {request.error} Use Send request in the list.
            </p>
          ) : (
            <p>{request.message}</p>
          )}
        </div>
        <DialogFooter>
          <Button onClick={onSaved}>Done</Button>
        </DialogFooter>
      </>
    )
  }

  const fieldError = (name: SubcontractorField) =>
    result.fieldErrors?.[name]?.[0]

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-4">
      {FIELDS.map(({ name, label, type, required }) => {
        const error = fieldError(name)
        return (
          <div key={name} className="grid gap-1.5">
            <Label htmlFor={name}>
              {label}
              {!required && (
                <span className="font-normal text-muted-foreground">
                  Optional
                </span>
              )}
            </Label>
            <Input
              id={name}
              name={name}
              type={type}
              defaultValue={sub?.[name] ?? ""}
              aria-required={required}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? `${name}-error` : undefined}
              autoComplete="off"
            />
            {error && (
              <p id={`${name}-error`} className="text-sm text-destructive">
                {error}
              </p>
            )}
          </div>
        )
      })}
      <div className="grid gap-1.5">
        <Label htmlFor="requirement_template_id">Insurance requirements</Label>
        <TemplateSelect
          id="requirement_template_id"
          name="requirement_template_id"
          className="w-full"
          templates={templates}
          defaultValue={sub?.requirement_template_id ?? ""}
        />
        {fieldError("requirement_template_id") && (
          <p className="text-sm text-destructive">
            {fieldError("requirement_template_id")}
          </p>
        )}
      </div>
      {!sub && (
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            name="send_request"
            defaultChecked
            className="size-4 accent-primary"
          />
          Send upload request now
        </label>
      )}
      {result.error && (
        <p role="alert" className="text-sm text-destructive">
          {result.error}
        </p>
      )}
      <DialogFooter>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : sub ? "Save changes" : "Add subcontractor"}
        </Button>
      </DialogFooter>
    </form>
  )
}
