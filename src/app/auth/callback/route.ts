import { NextResponse, type NextRequest } from "next/server"

import { appUrl } from "@/lib/env"
import { safeNext } from "@/lib/safe-next"
import { createClient } from "@/lib/supabase/server"

/**
 * Finishes magic link sign-in. Supports both link formats:
 * - `code`: Supabase's default email template (PKCE, same browser only)
 * - `token_hash`: the custom template in the README (works on any device)
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const code = params.get("code")
  const tokenHash = params.get("token_hash")
  const next = safeNext(params.get("next"))

  let signedIn = false
  if (tokenHash || code) {
    const supabase = await createClient()
    const { error } = tokenHash
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "email" })
      : await supabase.auth.exchangeCodeForSession(code!)
    if (error) console.error("Sign-in link rejected:", error.code ?? error.name)
    signedIn = !error
  }

  const loginUrl = `/login?error=link&next=${encodeURIComponent(next)}`
  const response = NextResponse.redirect(
    new URL(signedIn ? next : loginUrl, appUrl())
  )
  response.headers.set("Cache-Control", "private, no-store")
  return response
}
