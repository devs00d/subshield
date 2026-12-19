"use client"

import { useActionState } from "react"

import { sendMagicLink, type LoginState } from "@/app/login/actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function LoginForm({
  next,
  initialError,
}: {
  next: string
  initialError?: string
}) {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(
    sendMagicLink,
    { error: initialError }
  )

  if (state.sentTo) {
    return (
      <p role="status" className="text-sm">
        We sent a sign-in link to <strong>{state.sentTo}</strong>. Open it in
        this browser to finish signing in.
      </p>
    )
  }

  return (
    <form action={formAction} className="grid gap-4">
      <input type="hidden" name="next" value={next} />
      <div className="grid gap-2">
        <Label htmlFor="email">Work email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          defaultValue={state.email}
          aria-describedby={state.error ? "login-error" : undefined}
          required
          autoFocus
        />
      </div>
      {state.error && (
        <p id="login-error" role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Sending…" : "Email me a sign-in link"}
      </Button>
    </form>
  )
}
