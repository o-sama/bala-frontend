import { Star } from "lucide-react"

import { cn } from "@/lib/utils"
import { RATINGS } from "./review-data"

/** Read-only star display; the visible "n/5" text carries the value for screen readers. */
export function RatingStars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span className="flex gap-0.5" dir="ltr" aria-hidden="true">
        {RATINGS.map((rating) => (
          <Star key={rating} className={cn("size-4", rating <= value ? "fill-primary text-primary" : "text-muted-foreground/40")} />
        ))}
      </span>
      <bdi>{value}/5</bdi>
    </span>
  )
}
