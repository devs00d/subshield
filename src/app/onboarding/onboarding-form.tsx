"use client"

import { useActionState } from "react"

import {
  createOrganization,
  type OnboardingState,
} from "@/app/onboarding/actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function OnboardingForm() {
  const [state, formAction, pending] = useActionState<
    OnboardingState,
    FormData
  >(createOrganization, {})

  return (
    <form action={formAction} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="name">Company name</Label>
        <Input
          id="name"
          name="name"
          autoComplete="organization"
          placeholder="Acme Builders"
          maxLength={120}
          defaultValue={state.name}
          aria-describedby={state.error ? "name-error" : undefined}
          required
          autoFocus
        />
      </div>
      {state.error && (
        <p id="name-error" role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Creating…" : "Create company"}
      </Button>
    </form>
  )
}
