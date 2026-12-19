import { Skeleton } from "@/components/ui/skeleton"

/** Placeholder while a page loads: a heading, then blocks of the given heights and layout. */
export function PageSkeleton({
  blocks,
  className = "grid gap-4",
}: {
  blocks: string[]
  className?: string
}) {
  return (
    <div role="status" className="grid grid-cols-1 gap-6">
      <span className="sr-only">Loading…</span>
      <Skeleton className="h-7 w-48" />
      <div className={className}>
        {blocks.map((height, index) => (
          <Skeleton key={index} className={height} />
        ))}
      </div>
    </div>
  )
}
