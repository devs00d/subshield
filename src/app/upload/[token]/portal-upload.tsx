"use client"

import { CircleCheck } from "lucide-react"
import { useState } from "react"

import { UploadForm } from "@/components/upload-form"

/** `children` is the request details, which the success message replaces. */
export function PortalUpload({
  token,
  orgName,
  children,
}: {
  token: string
  orgName: string
  children: React.ReactNode
}) {
  const [done, setDone] = useState(false)

  if (done) {
    return (
      <div
        role="status"
        className="grid justify-items-center gap-3 py-12 text-center"
      >
        <CircleCheck className="size-12 text-green-700" aria-hidden />
        <h1 className="text-xl font-semibold">Certificate received</h1>
        <p className="text-muted-foreground">
          Thanks, {orgName} will review your certificate. You can close this
          page.
        </p>
      </div>
    )
  }

  return (
    <>
      {children}
      <UploadForm
        endpoint={`/api/upload/${token}`}
        onUploaded={() => setDone(true)}
      />
    </>
  )
}
