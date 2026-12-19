import { z } from "zod"

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
})

/** Validated on first use, not at import, so `next build` works without secrets. */
export function publicEnv() {
  // NEXT_PUBLIC_ vars are inlined at build time, so each must be read by its literal name.
  const parsed = publicEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  })
  if (!parsed.success) {
    const names = parsed.error.issues.map((i) => i.path.join(".")).join(", ")
    throw new Error(
      `Missing or invalid environment variables: ${names}. Set them in .env.local and restart.`
    )
  }
  return parsed.data
}

export function appUrl() {
  const url = process.env.APP_URL?.replace(/\/+$/, "")
  if (url) return url
  if (process.env.NODE_ENV !== "production") return "http://localhost:3000"
  throw new Error("Missing environment variable: APP_URL")
}
