import type { ReactNode } from "react"
import { Star } from "lucide-react"

import { cn } from "@/lib/utils"
import type { ReviewCopy } from "./review-copy"
import { RATINGS } from "./review-data"

interface StarRatingProps {
  label: string
  name: string
  value: number | null
  onChange: (rating: number | null) => void
  /** Optional ratings offer "Not assessed" in the same row instead of a required star value. */
  optional?: boolean
  copy: Pick<ReviewCopy, "starLabel" | "unrated" | "notAssessed">
  /** Rendered before the legend text, e.g. an icon tile. */
  icon?: ReactNode
  hint?: string
}

const pillClassName =
  "relative grid h-10 cursor-pointer place-items-center rounded-full border border-border bg-card px-4 text-sm font-medium text-muted-foreground transition-colors has-checked:border-primary has-checked:bg-selected has-checked:text-primary has-focus-visible:ring-2 has-focus-visible:ring-ring"

export function StarRating({ label, name, value, onChange, optional, copy, icon, hint }: StarRatingProps) {
  const hintId = hint ? `${name}-hint` : undefined

  return (
    // The wrapper takes any spacing from the parent: a fieldset's legend sits above its padding.
    <div>
    <fieldset className="min-w-0 space-y-2" aria-describedby={hintId}>
      <legend className="flex items-center gap-2.5 text-sm font-semibold">
        {icon}
        <span>
          {label}
          {!optional && <span className="text-muted-foreground"> *</span>}
        </span>
      </legend>
      <div className="flex flex-wrap items-center gap-2">
        {/* Stars read left to right in every language; .star-row (globals.css) adds the hover preview. */}
        <div className="star-row -ms-1.5 flex" dir="ltr">
          {RATINGS.map((rating) => (
            <label key={rating} className="relative grid size-11 cursor-pointer place-items-center rounded-full has-focus-visible:ring-2 has-focus-visible:ring-ring">
              <input
                className="absolute inset-0 m-0 size-full cursor-pointer opacity-0"
                type="radio"
                name={name}
                value={rating}
                checked={value === rating}
                onChange={() => onChange(rating)}
                aria-label={copy.starLabel(rating)}
              />
              <Star
                aria-hidden="true"
                className={cn("size-7 text-muted-foreground/50 transition-colors", value !== null && rating <= value && "fill-primary text-primary")}
              />
            </label>
          ))}
        </div>
        {optional ? (
          <label className={cn(pillClassName, "ms-1")}>
            <input className="absolute inset-0 m-0 size-full cursor-pointer opacity-0" type="radio" name={name} checked={value === null} onChange={() => onChange(null)} />
            {copy.notAssessed}
          </label>
        ) : (
          <span className="text-sm text-muted-foreground">{value ? <bdi>{value}/5</bdi> : copy.unrated}</span>
        )}
      </div>
      {hint && <p id={hintId} className="text-xs leading-relaxed text-muted-foreground">{hint}</p>}
    </fieldset>
    </div>
  )
}
