"use server"

import { redirect } from "next/navigation"
import { z } from "zod"

import { appUrl } from "@/lib/env"
import { safeNext } from "@/lib/safe-next"
import { createClient } from "@/lib/supabase/server"

export type LoginState = { sentTo?: string; error?: string; email?: string }

const emailSchema = z.string().trim().toLowerCase().pipe(z.email())

export async function sendMagicLink(
  _prev: LoginState,
  formData: FormData
): Promise<LoginState> {
  const parsed = emailSchema.safeParse(formData.get("email"))
  if (!parsed.success) {
    return {
      error: "Enter a valid email address.",
      email: String(formData.get("email") ?? ""),
    }
  }
  const email = parsed.data

  const callback = new URL("/auth/callback", appUrl())
  callback.searchParams.set("next", safeNext(formData.get("next")))

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: callback.toString() },
  })

  if (error) {
    console.error("Magic link request failed:", error.code ?? error.message)
    return {
      email,
      error:
        error.status === 429
          ? "Too many attempts. Wait a minute, then try again."
          : "We could not send the link. Try again in a moment.",
    }
  }
  return { sentTo: email }
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut({ scope: "local" })
  redirect("/login")
}
