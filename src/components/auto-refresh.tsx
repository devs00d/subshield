"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"

/** Reloads the page data every few seconds. Render it only while something is in progress. */
export function AutoRefresh() {
  const router = useRouter()

  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) router.refresh()
    }, 4000)
    return () => clearInterval(timer)
  }, [router])

  return null
}
