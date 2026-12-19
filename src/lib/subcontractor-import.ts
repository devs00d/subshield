import { parseCsv } from "@/lib/csv"
import {
  contactSchema,
  duplicateKey,
  type ContactInput,
} from "@/lib/subcontractors"

export const MAX_IMPORT_ROWS = 500

export const IMPORT_COLUMNS = [
  "company_name",
  "contact_email",
  "contact_name",
  "trade",
  "contact_phone",
] as const satisfies readonly (keyof ContactInput)[]

const REQUIRED_COLUMNS = ["company_name", "contact_email"] as const

export type ImportRow = {
  /** Row number as shown in a spreadsheet. The header is row 1. */
  line: number
  values: ContactInput
  errors: string[]
}

export type ImportPreview =
  | { ok: true; rows: ImportRow[] }
  | { ok: false; error: string }

/** Turns CSV text into rows to preview. `existingKeys` come from `duplicateKey`. */
export function previewImport(
  text: string,
  existingKeys: ReadonlySet<string>
): ImportPreview {
  let table: string[][]
  try {
    table = parseCsv(text)
  } catch {
    return {
      ok: false,
      error: "This file has a quote that is never closed, so it can't be read.",
    }
  }

  const header = (table[0] ?? []).map((cell) =>
    cell.trim().toLowerCase().replace(/[\s-]+/g, "_")
  )
  const missing = REQUIRED_COLUMNS.filter((name) => !header.includes(name))
  if (missing.length > 0) {
    return {
      ok: false,
      error: `The first row must contain column names. Missing: ${missing.join(", ")}.`,
    }
  }

  const seen = new Map<string, number>()
  const rows: ImportRow[] = []

  table.forEach((cells, index) => {
    if (index === 0 || cells.every((cell) => cell.trim() === "")) return
    const line = index + 1

    const values = Object.fromEntries(
      IMPORT_COLUMNS.map((name) => [
        name,
        (cells[header.indexOf(name)] ?? "").trim(),
      ])
    ) as ContactInput

    const parsed = contactSchema.safeParse(values)
    const errors = parsed.success
      ? []
      : parsed.error.issues.map(
          (issue) => `${issue.path.join(".")}: ${issue.message}`
        )

    // An unquoted comma shifts every later column, so the values can't be trusted.
    if (cells.slice(header.length).some((cell) => cell.trim() !== "")) {
      errors.push("More values than columns. Put quotes around text with commas.")
    }

    if (errors.length === 0) {
      const key = duplicateKey(values)
      const firstLine = seen.get(key)
      if (existingKeys.has(key)) errors.push("Already in your list.")
      else if (firstLine) errors.push(`Same as row ${firstLine}.`)
      else seen.set(key, line)
    }

    rows.push({ line, values, errors })
  })

  if (rows.length === 0) {
    return { ok: false, error: "This file has column names but no rows." }
  }
  if (rows.length > MAX_IMPORT_ROWS) {
    return {
      ok: false,
      error: `This file has ${rows.length} rows. Import up to ${MAX_IMPORT_ROWS} at a time.`,
    }
  }
  return { ok: true, rows }
}
