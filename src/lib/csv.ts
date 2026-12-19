/** Minimal RFC 4180 parser: quoted fields, escaped quotes, newlines in quotes, LF/CRLF/CR. */
export function parseCsv(text: string): string[][] {
  const input = text.replace(/^\uFEFF/, "")
  const rows: string[][] = []
  let row: string[] = []
  let field = ""
  let quoted = false

  const endField = () => {
    row.push(field)
    field = ""
  }
  const endRow = () => {
    endField()
    rows.push(row)
    row = []
  }

  for (let i = 0; i < input.length; i++) {
    const char = input[i]
    if (quoted) {
      if (char !== '"') field += char
      else if (input[i + 1] === '"') {
        field += '"'
        i++
      } else quoted = false
    } else if (char === '"' && field.trim() === "") {
      field = ""
      quoted = true
    } else if (char === ",") endField()
    else if (char === "\n") endRow()
    else if (char === "\r") {
      if (input[i + 1] === "\n") i++
      endRow()
    } else field += char
  }

  if (quoted) throw new Error("Unclosed quote")
  if (field !== "" || row.length > 0) endRow()
  return rows
}
