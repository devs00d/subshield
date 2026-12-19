"use client"

import { useState, useTransition } from "react"

import {
  updateOrganization,
  type OrganizationResult,
} from "@/app/(app)/settings/actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { OrganizationField } from "@/lib/organization"

const FIELDS: {
  name: OrganizationField
  label: string
  hint: string
  type?: string
}[] = [
  {
    name: "name",
    label: "Company name",
    hint: "Subcontractors see this name in emails and on the upload page.",
  },
  {
    name: "reply_to_email",
    label: "Reply-to email",
    hint: "Replies to requests and reminders go here. Leave blank if you don't want replies.",
    type: "email",
  },
]

export function OrganizationForm({
  org,
  disabled,
}: {
  org: Record<OrganizationField, string | null>
  disabled: boolean
}) {
  const [result, setResult] = useState<OrganizationResult>({})
  const [saved, setSaved] = useState(false)
  const [pending, startTransition] = useTransition()

  // onSubmit rather than `action`, which would clear the fields after an error.
  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    setSaved(false)
    startTransition(async () => {
      const next = await updateOrganization(formData)
      setResult(next)
      setSaved(!next.error && !next.fieldErrors)
    })
  }

  return (
    <form
      onSubmit={handleSubmit}
      onChange={() => setSaved(false)}
      noValidate
      className="grid max-w-md gap-4"
    >
      {FIELDS.map(({ name, label, hint, type }) => {
        const error = result.fieldErrors?.[name]?.[0]
        return (
          <div key={name} className="grid gap-1.5">
            <Label htmlFor={name}>{label}</Label>
            <Input
              id={name}
              name={name}
              type={type}
              defaultValue={org[name] ?? ""}
              disabled={disabled}
              aria-invalid={Boolean(error)}
              aria-describedby={`${name}-hint`}
              autoComplete="off"
            />
            <p
              id={`${name}-hint`}
              className={
                error ? "text-sm text-destructive" : "text-sm text-muted-foreground"
              }
            >
              {error ?? hint}
            </p>
          </div>
        )
      })}
      {disabled ? (
        <p className="text-sm text-muted-foreground">
          Only owners and admins can change these.
        </p>
      ) : (
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : "Save changes"}
          </Button>
          {saved && (
            <p role="status" className="text-sm text-muted-foreground">
              Saved.
            </p>
          )}
        </div>
      )}
      {result.error && (
        <p role="alert" className="text-sm text-destructive">
          {result.error}
        </p>
      )}
    </form>
  )
}
