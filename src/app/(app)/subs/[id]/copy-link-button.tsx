"use client"

import { useState, useTransition } from "react"

import { createUploadLink } from "@/app/(app)/subs/request-actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

/**
 * Creates a new link and copies it. Only token hashes are stored, so an
 * existing link can't be shown again.
 */
export function CopyLinkButton({ subId }: { subId: string }) {
  const [url, setUrl] = useState<string>()
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string>()
  const [pending, startTransition] = useTransition()

  function handleClick() {
    setError(undefined)
    startTransition(async () => {
      const result = await createUploadLink(subId)
      if ("error" in result) {
        setError(result.error)
        return
      }
      let ok = true
      try {
        await navigator.clipboard.writeText(result.url)
      } catch {
        ok = false
      }
      setUrl(result.url)
      setCopied(ok)
    })
  }

  return (
    <div className="grid gap-2">
      <Button
        variant="outline"
        className="w-fit"
        onClick={handleClick}
        disabled={pending}
      >
        {pending ? "Creating link…" : "Copy upload link"}
      </Button>
      {url && (
        <>
          <Input
            readOnly
            aria-label="Upload link"
            value={url}
            onFocus={(event) => event.target.select()}
          />
          <p role="status" className="text-sm text-muted-foreground">
            {copied ? "Copied." : "Select the link above to copy it."} It works
            once, and earlier links no longer work.
          </p>
        </>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
