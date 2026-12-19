"use client"

import { FileText, Upload, X } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { uploadFiles } from "@/lib/upload-client"
import { checkUploadFile, MAX_FILES } from "@/lib/upload-rules"
import { cn } from "@/lib/utils"

export function UploadForm({
  endpoint,
  onUploaded,
}: {
  endpoint: string
  onUploaded: () => void
}) {
  const [files, setFiles] = useState<File[]>([])
  const [errors, setErrors] = useState<string[]>([])
  /** Sent fraction of each file, or null while not uploading. */
  const [progress, setProgress] = useState<number[] | null>(null)
  const [dragging, setDragging] = useState(false)
  const uploading = progress !== null

  async function addFiles(added: File[]) {
    if (uploading || added.length === 0) return
    const problems: string[] = []
    const accepted: File[] = []
    for (const file of added) {
      const problem = await checkUploadFile(file)
      if (problem) problems.push(problem)
      else accepted.push(file)
    }
    if (files.length + accepted.length > MAX_FILES) {
      problems.push(`You can upload up to ${MAX_FILES} files.`)
    }
    setFiles([...files, ...accepted].slice(0, MAX_FILES))
    setErrors(problems)
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setErrors([])
    setProgress(files.map(() => 0))
    const error = await uploadFiles(endpoint, files, (index, fraction) =>
      setProgress((current) =>
        (current ?? []).map((value, i) => (i === index ? fraction : value))
      )
    )
    setProgress(null)
    if (error) setErrors([error])
    else onUploaded()
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4">
      <label
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          addFiles(Array.from(event.dataTransfer.files))
        }}
        className={cn(
          "flex min-h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-4 text-center transition duration-200 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 hover:bg-muted/50 active:scale-[0.99]",
          // Ignoring the children keeps dragleave from firing while still inside.
          dragging &&
            "animate-drop-target border-blue-500 bg-blue-50 *:pointer-events-none hover:bg-blue-50",
          uploading && "pointer-events-none opacity-50"
        )}
      >
        <Upload
          className={cn(
            "size-6 transition duration-200",
            dragging && "-translate-y-1 scale-110 text-blue-600"
          )}
          aria-hidden
        />
        <span className="text-base font-medium">
          {dragging ? "Drop to add" : "Choose a file or take a photo"}
        </span>
        <span className="text-sm text-muted-foreground">
          PDF, JPG or PNG. Up to {MAX_FILES} files, 10 MB each.
        </span>
        {/* Listing exact image types makes iPhones convert HEIC photos to JPG. */}
        <input
          type="file"
          multiple
          accept="application/pdf,image/jpeg,image/png"
          className="sr-only"
          disabled={uploading}
          onChange={(event) => {
            addFiles(Array.from(event.target.files ?? []))
            // Lets the same file be chosen again after it was removed.
            event.target.value = ""
          }}
        />
      </label>

      {files.length > 0 && (
        <ul className="grid grid-cols-1 gap-2">
          {files.map((file, index) => {
            const percent = Math.round((progress?.[index] ?? 0) * 100)
            return (
              <li
                key={index}
                className="animate-in rounded-lg border p-2 pl-3 duration-200 fade-in-0 slide-in-from-top-1"
              >
                <div className="flex min-h-11 items-center gap-3">
                  <FileText className="size-5 shrink-0" aria-hidden />
                  <span className="min-w-0 flex-1 truncate text-sm">
                    {file.name}
                  </span>
                  {uploading ? (
                    <span className="pr-2 text-sm tabular-nums">
                      {percent}%
                    </span>
                  ) : (
                    <Button
                      type="button"
                      variant="ghost"
                      className="size-11"
                      onClick={() =>
                        setFiles(files.filter((_, i) => i !== index))
                      }
                    >
                      <X aria-hidden />
                      <span className="sr-only">Remove {file.name}</span>
                    </Button>
                  )}
                </div>
                {uploading && (
                  <div
                    role="progressbar"
                    aria-label={`Uploading ${file.name}`}
                    aria-valuenow={percent}
                    className="mt-1 mr-1 h-1.5 overflow-hidden rounded-full bg-muted"
                  >
                    <div
                      className="h-full bg-primary transition-[width]"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {errors.length > 0 && (
        <div role="alert" className="text-sm text-destructive">
          {errors.map((error, index) => (
            <p key={index} className="wrap-anywhere">
              {error}
            </p>
          ))}
        </div>
      )}

      <Button
        type="submit"
        className="h-12 text-base"
        disabled={uploading || files.length === 0}
      >
        {uploading ? "Uploading…" : "Submit"}
      </Button>
    </form>
  )
}
