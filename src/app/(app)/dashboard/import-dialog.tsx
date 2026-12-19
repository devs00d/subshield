"use client"

import { useState, useTransition } from "react"

import { importSubcontractors } from "@/app/(app)/subs/actions"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  IMPORT_COLUMNS,
  previewImport,
  type ImportPreview,
} from "@/lib/subcontractor-import"
import { cn } from "@/lib/utils"

const MAX_FILE_BYTES = 512 * 1024

const plural = (count: number, noun: string) =>
  `${count} ${noun}${count === 1 ? "" : "s"}`

/** Excel on Windows often saves CSV as Windows-1252 instead of UTF-8. */
async function readText(file: File) {
  const bytes = await file.arrayBuffer()
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder("windows-1252").decode(bytes)
  }
}

export function ImportDialog({
  existingKeys,
  children,
}: {
  existingKeys: string[]
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] grid-cols-1 overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Import subcontractors</DialogTitle>
          <DialogDescription>
            The first row must contain column names. Required: company_name,
            contact_email. Optional: contact_name, trade, contact_phone.
          </DialogDescription>
        </DialogHeader>
        <ImportForm
          existingKeys={existingKeys}
          onClose={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}

function ImportForm({
  existingKeys,
  onClose,
}: {
  existingKeys: string[]
  onClose: () => void
}) {
  const [preview, setPreview] = useState<ImportPreview>()
  const [inserted, setInserted] = useState<number>()
  const [error, setError] = useState<string>()
  const [pending, startTransition] = useTransition()

  async function handleFile(file: File | undefined) {
    setError(undefined)
    setPreview(undefined)
    if (!file) return
    if (file.size > MAX_FILE_BYTES) {
      setPreview({ ok: false, error: "This file is larger than 512 KB." })
      return
    }
    setPreview(previewImport(await readText(file), new Set(existingKeys)))
  }

  if (inserted !== undefined) {
    return (
      <>
        <p role="status">{plural(inserted, "subcontractor")} imported.</p>
        <DialogFooter>
          <Button onClick={onClose}>Done</Button>
        </DialogFooter>
      </>
    )
  }

  const rows = preview?.ok ? preview.rows : []
  const validRows = rows.filter((row) => row.errors.length === 0)
  const skipped = rows.length - validRows.length

  function handleImport() {
    setError(undefined)
    startTransition(async () => {
      const result = await importSubcontractors(
        validRows.map((row) => row.values)
      )
      if (result.error) setError(result.error)
      else setInserted(result.inserted ?? 0)
    })
  }

  return (
    <>
      <div className="grid gap-1.5">
        <Label htmlFor="csv-file">CSV file</Label>
        <Input
          id="csv-file"
          type="file"
          accept=".csv,text/csv"
          disabled={pending}
          onChange={(event) => handleFile(event.target.files?.[0])}
        />
      </div>
      {preview && !preview.ok && (
        <p role="alert" className="text-destructive">
          {preview.error}
        </p>
      )}
      {rows.length > 0 && (
        <>
          <p role="status">
            {validRows.length} of {plural(rows.length, "row")} ready to import.
            {skipped > 0 &&
              ` ${plural(skipped, "row")} with problems will be skipped.`}
          </p>
          <div className="max-h-80 overflow-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Row</TableHead>
                  <TableHead>Problems</TableHead>
                  {IMPORT_COLUMNS.map((name) => (
                    <TableHead key={name}>{name}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow
                    key={row.line}
                    className={cn(row.errors.length > 0 && "bg-red-50")}
                  >
                    <TableCell className="tabular-nums">{row.line}</TableCell>
                    <TableCell className="min-w-48 whitespace-normal text-destructive">
                      {row.errors.map((message) => (
                        <div key={message}>{message}</div>
                      ))}
                    </TableCell>
                    {IMPORT_COLUMNS.map((name) => (
                      <TableCell key={name} className="max-w-48 truncate">
                        {row.values[name]}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <DialogFooter>
        <Button
          onClick={handleImport}
          disabled={pending || validRows.length === 0}
        >
          {pending
            ? "Importing…"
            : validRows.length > 0
              ? `Import ${plural(validRows.length, "subcontractor")}`
              : "Import"}
        </Button>
      </DialogFooter>
    </>
  )
}
