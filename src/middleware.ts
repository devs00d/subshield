import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

import { publicEnv } from "@/lib/env"

const PUBLIC_PATHS = [
  "/login",
  "/auth",
  "/terms",
  "/privacy",
  "/alternatives",
  "/guides",
]

/**
 * Refreshes the Supabase session. Sends signed-out visitors to the login page,
 * and signed-in ones from the landing page to the dashboard.
 */
export async function middleware(request: NextRequest) {
  const env = publicEnv()
  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet, headers) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value)
          }
          response = NextResponse.next({ request })
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options)
          }
          for (const [key, value] of Object.entries(headers)) {
            response.headers.set(key, value)
          }
        },
      },
    }
  )

  // Must run before the response is returned: this is what refreshes an expired session.
  const { data } = await supabase.auth.getClaims()

  const { pathname, search } = request.nextUrl
  const isLanding = pathname === "/"
  const isPublic =
    isLanding ||
    PUBLIC_PATHS.some(
      (path) => pathname === path || pathname.startsWith(`${path}/`)
    )

  const redirectTo = (url: URL) => {
    const redirect = NextResponse.redirect(url)
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie)
    redirect.headers.set("Cache-Control", "private, no-store")
    return redirect
  }

  if (data?.claims && isLanding) {
    return redirectTo(new URL("/dashboard", request.url))
  }
  if (!data?.claims && !isPublic) {
    const loginUrl = new URL("/login", request.url)
    loginUrl.searchParams.set("next", pathname + search)
    return redirectTo(loginUrl)
  }

  return response
}

export const config = {
  // The sub portal (/upload) and API routes do their own auth and never use a user session.
  matcher: [
    "/((?!api/|upload/|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
}
