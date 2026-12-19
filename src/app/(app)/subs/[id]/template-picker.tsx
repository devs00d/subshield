"use client"

import { useOptimistic, useTransition } from "react"

import { setRequirementTemplate } from "@/app/(app)/subs/actions"
import { toastError } from "@/components/toaster"
import { TemplateSelect, type TemplateOption } from "@/components/template-select"

/** Saves as soon as a different template is chosen. */
export function TemplatePicker({
  subId,
  templateId,
  templates,
}: {
  subId: string
  templateId: string | null
  templates: TemplateOption[]
}) {
  const [value, setValue] = useOptimistic(templateId ?? "")
  const [pending, startTransition] = useTransition()

  return (
    <div className="grid gap-1.5">
      <TemplateSelect
        aria-label="Requirement template"
        className="w-full"
        templates={templates}
        value={value}
        disabled={pending}
        onChange={(event) => {
          const next = event.target.value
          startTransition(async () => {
            setValue(next)
            const result = await setRequirementTemplate(subId, next)
            if (result.error) toastError(result.error)
          })
        }}
      />
    </div>
  )
}
