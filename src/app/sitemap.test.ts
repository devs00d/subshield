import { existsSync } from "node:fs"
import { afterEach, describe, expect, it, vi } from "vitest"

import sitemap from "@/app/sitemap"
import { PUBLIC_PAGES } from "@/lib/site"

afterEach(() => vi.unstubAllEnvs())

describe("sitemap", () => {
  it("lists every public page under APP_URL", () => {
    vi.stubEnv("APP_URL", "https://app.test/")
    expect(sitemap().map((entry) => entry.url)).toEqual(
      PUBLIC_PAGES.map((path) => `https://app.test${path}`)
    )
  })

  it("falls back to the Vercel production domain", () => {
    vi.stubEnv("APP_URL", "")
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "shield.vercel.app")
    expect(sitemap()[0].url).toBe("https://shield.vercel.app/")
  })

  it("only lists pages that exist", () => {
    for (const path of PUBLIC_PAGES) {
      expect(existsSync(`src/app/(marketing)${path}/page.tsx`), path).toBe(true)
    }
  })
})
