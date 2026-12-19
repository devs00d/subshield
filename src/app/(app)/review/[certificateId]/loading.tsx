import { PageSkeleton } from "@/components/page-skeleton"

export default function Loading() {
  return (
    <PageSkeleton
      className="grid gap-6 lg:grid-cols-2"
      blocks={["h-[70dvh]", "h-[70dvh]"]}
    />
  )
}
