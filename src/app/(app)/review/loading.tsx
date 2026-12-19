import { PageSkeleton } from "@/components/page-skeleton"

export default function Loading() {
  return (
    <PageSkeleton
      className="grid gap-4"
      blocks={["h-72"]}
    />
  )
}
