"use client"

import { X } from "lucide-react"
import { Toast } from "radix-ui"
import { useSyncExternalStore } from "react"

type Item = { id: number; message: string }

/** Matches the closing animation below. */
const CLOSE_MS = 200

const NONE: Item[] = []
let items = NONE
let nextId = 0
const listeners = new Set<() => void>()

function update(next: Item[]) {
  items = next
  for (const listener of listeners) listener()
}

/** Shows an error in the corner. For actions without a form or dialog to show it in. */
export function toastError(message: string) {
  update([...items, { id: nextId++, message }])
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function Toaster() {
  const current = useSyncExternalStore(
    subscribe,
    () => items,
    () => NONE
  )

  return (
    <Toast.Provider duration={8000}>
      {current.map(({ id, message }) => (
        <Toast.Root
          key={id}
          onOpenChange={(open) => {
            if (open) return
            setTimeout(
              () => update(items.filter((item) => item.id !== id)),
              CLOSE_MS
            )
          }}
          className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-background p-4 text-sm shadow-lg duration-200 ease-out data-open:animate-in data-open:fade-in-0 data-open:slide-in-from-bottom-4 data-closed:animate-out data-closed:fill-mode-forwards data-closed:fade-out-0 data-closed:slide-out-to-right-8"
        >
          <Toast.Description className="flex-1 wrap-anywhere text-destructive">
            {message}
          </Toast.Description>
          <Toast.Close className="rounded transition-transform outline-none active:scale-90 focus-visible:ring-3 focus-visible:ring-ring/50">
            <X className="size-4" aria-hidden />
            <span className="sr-only">Dismiss</span>
          </Toast.Close>
        </Toast.Root>
      ))}
      <Toast.Viewport className="fixed right-0 bottom-0 z-50 flex w-full max-w-sm flex-col gap-2 p-4 outline-none" />
    </Toast.Provider>
  )
}
