"use client"

import { useState } from "react"

import { AnimatedCheck } from "@/components/animated-check"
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
        <AnimatedCheck className="size-16" />
        <h1 className="animate-reveal text-xl font-semibold [animation-delay:350ms]">
          Certificate received
        </h1>
        <p className="animate-reveal text-muted-foreground [animation-delay:450ms]">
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
