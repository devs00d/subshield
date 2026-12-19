import { describe, expect, it } from "vitest"

import { parseCsv } from "@/lib/csv"
import { previewImport } from "@/lib/subcontractor-import"
import { duplicateKey } from "@/lib/subcontractors"

const NONE = new Set<string>()

function rowsOf(text: string, existing: ReadonlySet<string> = NONE) {
  const preview = previewImport(text, existing)
  if (!preview.ok) throw new Error(preview.error)
  return preview.rows
}

describe("parseCsv", () => {
  it("handles quotes, commas, newlines and escaped quotes", () => {
    expect(parseCsv('a,"b, c"\r\n"d\ne","say ""hi"""')).toEqual([
      ["a", "b, c"],
      ["d\ne", 'say "hi"'],
    ])
  })

  it("strips a BOM and ignores a trailing newline", () => {
    expect(parseCsv("\uFEFFa,b\n1,\n")).toEqual([
      ["a", "b"],
      ["1", ""],
    ])
  })

  it("keeps quotes inside unquoted text", () => {
    expect(parseCsv('5" pipe,x')).toEqual([['5" pipe', "x"]])
  })
})

describe("previewImport", () => {
  it("accepts reordered, differently cased and unknown columns", () => {
    const [row] = rowsOf(
      "Contact Email,Ignored,Company Name\nJo@Ace.com,zzz,Ace"
    )
    expect(row).toMatchObject({
      line: 2,
      errors: [],
      values: { company_name: "Ace", contact_email: "Jo@Ace.com", trade: "" },
    })
  })

  it("reports missing values with spreadsheet row numbers", () => {
    const rows = rowsOf("company_name,contact_email\nAce,a@a.com\n,\n,nope")
    expect(rows.map((r) => r.line)).toEqual([2, 4])
    expect(rows[1].errors).toHaveLength(2)
  })

  it("flags duplicates in the file and in the existing list", () => {
    const existing = new Set([
      duplicateKey({ company_name: "Old Co", contact_email: "o@o.com" }),
    ])
    const rows = rowsOf(
      "company_name,contact_email\nAce,a@a.com\nACE,A@a.com\nold co,O@o.com",
      existing
    )
    expect(rows.map((r) => r.errors)).toEqual([
      [],
      ["Same as row 2."],
      ["Already in your list."],
    ])
  })

  it("flags rows shifted by an unquoted comma", () => {
    const [row] = rowsOf("contact_email,company_name\na@a.com,Ace, Inc")
    expect(row.errors).toHaveLength(1)
  })

  it.each([
    ["", "Missing"],
    ["name,email\nAce,a@a.com", "Missing"],
    ["company_name,contact_email\n", "no rows"],
    ['company_name,contact_email\n"Ace,a@a.com', "quote"],
    [
      "company_name,contact_email\n" + "Ace,a@a.com\n".repeat(501),
      "up to 500",
    ],
  ])("rejects an unusable file %#", (text, message) => {
    const preview = previewImport(text, NONE)
    expect(preview.ok).toBe(false)
    if (!preview.ok) expect(preview.error).toContain(message)
  })
})
