"use client"

import { useActionState } from "react"

import {
  openBillingPortal,
  startCheckout,
} from "@/app/(app)/settings/billing-actions"
import { Button } from "@/components/ui/button"

/** Opens Stripe Checkout, or the customer portal when there is a subscription to manage. */
export function BillingButton({ manage }: { manage: boolean }) {
  const [state, formAction, pending] = useActionState(
    manage ? openBillingPortal : startCheckout,
    {}
  )

  return (
    <form action={formAction} className="grid justify-items-start gap-2">
      <Button
        type="submit"
        variant={manage ? "outline" : "default"}
        disabled={pending}
      >
        {pending ? "Opening…" : manage ? "Manage billing" : "Subscribe"}
      </Button>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
    </form>
  )
}
