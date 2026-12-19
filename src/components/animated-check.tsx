import { cn } from "@/lib/utils"

/** A green circle that pops in, then a checkmark that draws itself. */
export function AnimatedCheck({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      className={cn("animate-pop", className)}
    >
      <circle cx="12" cy="12" r="12" className="fill-green-600" />
      <path
        d="m7 12.5 3.5 3.5L17 9"
        pathLength={1}
        strokeDasharray={1}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="animate-draw stroke-white [animation-delay:250ms]"
      />
    </svg>
  )
}
