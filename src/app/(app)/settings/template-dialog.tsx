"use client"

import { useState, useTransition } from "react"

import { saveTemplate, type TemplateResult } from "@/app/(app)/settings/actions"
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
import type { TemplateField } from "@/lib/requirement-templates"
import type { Tables } from "@/lib/supabase/database.types"

const AMOUNTS = [
  ["gl_each_occurrence_min", "General Liability, per occurrence ($)"],
  ["gl_aggregate_min", "General Liability, aggregate ($)"],
  ["auto_combined_single_min", "Auto Liability, combined single limit ($)"],
  ["umbrella_each_occurrence_min", "Umbrella, per occurrence ($)"],
] as const
const CHECKBOXES = [
  ["workers_comp_required", "Workers' Comp required"],
  ["additional_insured_required", "Must list you as Additional Insured"],
  ["waiver_of_subrogation_required", "Waiver of subrogation required"],
] as const

/** Adds a requirement template, or edits `template` when it is given. `children` is the trigger button. */
export function TemplateDialog({
  template,
  children,
}: {
  template?: Tables<"requirement_templates">
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {template ? "Edit template" : "Add template"}
          </DialogTitle>
          <DialogDescription>
            Leave an amount blank if that coverage is not required.
            {template &&
              " Changes apply right away to every subcontractor that uses this template."}
          </DialogDescription>
        </DialogHeader>
        <TemplateForm template={template} onSaved={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}

function TemplateForm({
  template,
  onSaved,
}: {
  template?: Tables<"requirement_templates">
  onSaved: () => void
}) {
  const [result, setResult] = useState<TemplateResult>({})
  const [pending, startTransition] = useTransition()

  // onSubmit rather than `action`, which would clear the fields after an error.
  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    startTransition(async () => {
      const next = await saveTemplate(template?.id ?? null, formData)
      if (next.error || next.fieldErrors) setResult(next)
      else onSaved()
    })
  }

  const textField = (
    name: TemplateField,
    label: string,
    props: React.ComponentProps<typeof Input>
  ) => {
    const error = result.fieldErrors?.[name]?.[0]
    return (
      <div key={name} className="grid gap-1.5">
        <Label htmlFor={name}>{label}</Label>
        <Input
          id={name}
          name={name}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${name}-error` : undefined}
          autoComplete="off"
          {...props}
        />
        {error && (
          <p id={`${name}-error`} className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-4">
      {textField("name", "Name", {
        defaultValue: template?.name,
        "aria-required": true,
      })}
      {AMOUNTS.map(([name, label]) =>
        textField(name, label, {
          defaultValue: template?.[name]?.toLocaleString("en-US"),
          inputMode: "numeric",
          placeholder: "Not required",
        })
      )}
      <div className="grid gap-2">
        {CHECKBOXES.map(([name, label]) => (
          <label key={name} className="flex items-center gap-2">
            <input
              type="checkbox"
              name={name}
              defaultChecked={template?.[name]}
              className="size-4 accent-primary"
            />
            {label}
          </label>
        ))}
      </div>
      {result.error && (
        <p role="alert" className="text-sm text-destructive">
          {result.error}
        </p>
      )}
      <DialogFooter>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : template ? "Save changes" : "Add template"}
        </Button>
      </DialogFooter>
    </form>
  )
}
