import { PageSkeleton } from "@/components/page-skeleton"

export default function Loading() {
  return (
    <PageSkeleton
      className="grid grid-cols-2 gap-4 lg:grid-cols-4"
      blocks={["h-20", "h-20", "h-20", "h-20", "col-span-full h-96"]}
    />
  )
}
