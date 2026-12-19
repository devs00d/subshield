import { afterEach, expect, it, vi } from "vitest"

import { processCertificate } from "@/lib/extraction"

const saved = vi.hoisted(() => ({ values: null as unknown }))

vi.mock("@/lib/members", () => ({ getMemberEmails: async () => [] }))
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => {
    const query: Record<string, unknown> = {
      eq: () => query,
      maybeSingle: async () => ({
        data: {
          id: "c",
          org_id: "o",
          subcontractor_id: "s",
          file_path: "o/s/c.pdf",
          mime_type: "application/pdf",
          sub: { company_name: "Ace", org: { name: "Acme" } },
        },
        error: null,
      }),
      select: () => query,
      update: (values: unknown) => {
        saved.values = values
        return {
          eq: () => ({
            eq: () => ({
              select: async () => ({ data: [{ id: "c" }], error: null }),
            }),
          }),
        }
      },
    }
    return {
      from: () => query,
      storage: {
        from: () => ({
          download: async () => ({ data: new Blob(["%PDF"]), error: null }),
        }),
      },
    }
  },
}))

afterEach(() => vi.unstubAllEnvs())

it("hands the certificate to a person when production has no AI key", async () => {
  vi.stubEnv("NODE_ENV", "production")
  vi.stubEnv("ANTHROPIC_API_KEY", "")
  vi.stubEnv("APP_URL", "https://app.test")
  await processCertificate("c")
  // No extracted_json: sample values must never appear in production.
  expect(saved.values).toEqual({
    status: "pending_review",
    extraction_error: "Automatic reading is not set up.",
  })
})
