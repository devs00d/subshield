import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { LoginForm } from "@/app/login/login-form"
import { AuthCard } from "@/components/auth-card"
import { safeNext } from "@/lib/safe-next"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Sign in" }

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>
}) {
  const params = await searchParams
  const next = safeNext(params.next)

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (user) redirect(next)

  return (
    <AuthCard
      title="Sign in"
      description="No password needed. New here? The same link creates your account."
    >
      <LoginForm
        next={next}
        initialError={
          params.error
            ? "That sign-in link is invalid or has expired. Request a new one."
            : undefined
        }
      />
    </AuthCard>
  )
}
