import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { signOut } from "@/app/login/actions"
import { OnboardingForm } from "@/app/onboarding/onboarding-form"
import { AuthCard } from "@/components/auth-card"
import { Button } from "@/components/ui/button"
import { getMembership, requireUser } from "@/lib/auth"

export const metadata: Metadata = { title: "Set up your company" }

export default async function OnboardingPage() {
  const user = await requireUser()
  if (await getMembership()) redirect("/dashboard")

  return (
    <AuthCard
      title="Set up your company"
      description="Subcontractors see this name when you ask them for a certificate."
    >
      <OnboardingForm />
      <form action={signOut} className="mt-4 text-sm text-muted-foreground">
        Signed in as {user.email}.{" "}
        <Button type="submit" variant="link" className="h-auto p-0">
          Sign out
        </Button>
      </form>
    </AuthCard>
  )
}
