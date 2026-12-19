"use client"

import { ZoomIn, ZoomOut } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"

const ZOOM_LEVELS = [100, 150, 200, 300, 400]

export function ImageViewer({ src, alt }: { src: string; alt: string }) {
  const [level, setLevel] = useState(0)
  const zoom = ZOOM_LEVELS[level]

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-1 border-b p-1">
        <Button
          variant="ghost"
          size="icon"
          disabled={level === 0}
          onClick={() => setLevel(level - 1)}
        >
          <ZoomOut aria-hidden />
          <span className="sr-only">Zoom out</span>
        </Button>
        <Button
          variant="ghost"
          size="icon"
          disabled={level === ZOOM_LEVELS.length - 1}
          onClick={() => setLevel(level + 1)}
        >
          <ZoomIn aria-hidden />
          <span className="sr-only">Zoom in</span>
        </Button>
        <span className="px-1 text-sm tabular-nums">{zoom}%</span>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        {/* A short-lived signed URL: next/image would cache a private document. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} className="max-w-none" style={{ width: `${zoom}%` }} />
      </div>
    </div>
  )
}
