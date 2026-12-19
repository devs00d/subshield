import { createHash, timingSafeEqual } from "node:crypto"

import { runReminders } from "@/lib/reminders"

export const dynamic = "force-dynamic"
export const maxDuration = 300

/** Leaves a minute to finish the current email and the digests. */
const TIME_BUDGET_MS = 240_000

function isAuthorized(request: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret) return false
  const digest = (value: string) => createHash("sha256").update(value).digest()
  return timingSafeEqual(
    digest(request.headers.get("authorization") ?? ""),
    digest(`Bearer ${secret}`)
  )
}

/** Called daily by Vercel Cron (see vercel.json). */
export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 })
  }
  try {
    const summary = await runReminders(Date.now() + TIME_BUDGET_MS)
    // A 500 makes partial failures visible in Vercel. The next run retries failed reminders.
    const ok = summary.failed === 0 && summary.digestsFailed === 0
    return Response.json(summary, { status: ok ? 200 : 500 })
  } catch (error) {
    console.error("Reminder run failed:", error)
    return Response.json({ error: "Reminder run failed" }, { status: 500 })
  }
}
