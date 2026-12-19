import "server-only"

import { createClient } from "@supabase/supabase-js"

import { publicEnv } from "@/lib/env"
import type { Database } from "@/lib/supabase/database.types"

/**
 * Service-role client. BYPASSES Row Level Security.
 * Only use it in route handlers, server actions and cron code that cannot run
 * with a user session, and scope every query by org_id yourself.
 */
export function createAdminClient() {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!serviceRoleKey) {
    throw new Error("Missing environment variable: SUPABASE_SERVICE_ROLE_KEY")
  }
  return createClient<Database>(
    publicEnv().NEXT_PUBLIC_SUPABASE_URL,
    serviceRoleKey,
    { auth: { persistSession: false, autoRefreshToken: false } }
  )
}
