import { PageSkeleton } from "@/components/page-skeleton"

export default function Loading() {
  return (
    <PageSkeleton
      className="grid gap-4 md:grid-cols-2"
      blocks={["h-44", "h-44", "col-span-full h-48", "col-span-full h-48"]}
    />
  )
}
