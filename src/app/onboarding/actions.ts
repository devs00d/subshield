"use server"

import { redirect } from "next/navigation"

import { getMembership } from "@/lib/auth"
import { organizationNameSchema } from "@/lib/organization"
import { createClient } from "@/lib/supabase/server"

export type OnboardingState = { error?: string; name?: string }

export async function createOrganization(
  _prev: OnboardingState,
  formData: FormData
): Promise<OnboardingState> {
  // Also verifies the session. Stops a second tab from creating a duplicate org.
  if (await getMembership()) redirect("/dashboard")

  const parsed = organizationNameSchema.safeParse(formData.get("name"))
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0].message,
      name: String(formData.get("name") ?? ""),
    }
  }

  const supabase = await createClient()
  const { error } = await supabase.rpc("create_organization", {
    _name: parsed.data,
  })
  if (error) {
    console.error("create_organization failed:", error.code, error.message)
    return {
      error: "We could not create your company. Try again in a moment.",
      name: parsed.data,
    }
  }
  redirect("/dashboard")
}
