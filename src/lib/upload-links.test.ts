import { describe, expect, it } from "vitest"

import { hashToken, isUsable } from "@/lib/upload-links"

const NOW = new Date("2026-06-15T12:00:00Z")
const fresh = {
  expires_at: "2026-06-29T12:00:00Z",
  used_at: null,
  revoked_at: null,
  sub: { archived_at: null },
}

describe("isUsable", () => {
  it("accepts a fresh link", () => {
    expect(isUsable(fresh, NOW)).toBe(true)
  })

  it.each([
    ["expired", { expires_at: "2026-06-15T11:59:59Z" }],
    ["expiring at this instant", { expires_at: NOW.toISOString() }],
    ["used", { used_at: "2026-06-15T11:00:00Z" }],
    ["revoked", { revoked_at: "2026-06-15T11:00:00Z" }],
    [
      "for an archived sub",
      { sub: { archived_at: "2026-06-15T11:00:00Z" } },
    ],
  ])("rejects a link that is %s", (_, change) => {
    expect(isUsable({ ...fresh, ...change }, NOW)).toBe(false)
  })
})

it("hashes tokens with SHA-256 as hex", () => {
  expect(hashToken("abc")).toBe(
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
  )
})
