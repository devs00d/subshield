"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { UploadForm } from "@/components/upload-form"

export function ManualUploadDialog({
  subId,
  companyName,
}: {
  subId: string
  companyName: string
}) {
  const [open, setOpen] = useState(false)
  const router = useRouter()

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">Upload on their behalf</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] grid-cols-1 overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Upload a certificate</DialogTitle>
          <DialogDescription className="wrap-anywhere">
            For {companyName}. Any upload link they have keeps working.
          </DialogDescription>
        </DialogHeader>
        <UploadForm
          endpoint={`/api/subs/${subId}/certificates`}
          onUploaded={() => {
            setOpen(false)
            router.refresh()
          }}
        />
      </DialogContent>
    </Dialog>
  )
}
