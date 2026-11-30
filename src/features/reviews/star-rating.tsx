import { Star } from "lucide-react"
import { RATINGS } from "./review-data"
import type { ReviewCopy } from "./review-copy"

interface StarRatingProps {
  label: string
  name: string
  value: number | null
  onChange: (rating: number | null) => void
  optional?: boolean
  copy: Pick<ReviewCopy, "starLabel" | "unrated" | "notAssessed">
}

export function StarRating({ label, name, value, onChange, optional, copy }: StarRatingProps) {
  return (
    <fieldset className="min-w-0 space-y-2">
      <legend className="text-sm font-bold">{label}{!optional && <span className="text-muted-foreground"> *</span>}</legend>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1" dir="ltr">
          {RATINGS.map((rating) => (
            <label key={rating} className="relative cursor-pointer">
              <input className="peer absolute inset-0 z-10 m-0 size-full cursor-pointer opacity-0" type="radio" name={name} value={rating} checked={value === rating} onChange={() => onChange(rating)} aria-label={copy.starLabel(rating)} />
              <span className="grid size-10 place-items-center rounded-xl border border-border peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-checked:border-primary peer-checked:bg-selected">
                <Star aria-hidden="true" className={`size-6 ${value !== null && rating <= value ? "fill-primary text-primary" : "text-muted-foreground/50"}`} />
              </span>
            </label>
          ))}
        </div>
        <span className="text-sm text-muted-foreground">{value ? `${value}/5` : copy.unrated}</span>
      </div>
      {optional && (
        <label className="flex w-fit cursor-pointer items-center gap-2 text-sm text-muted-foreground">
          <input type="radio" name={name} checked={value === null} onChange={() => onChange(null)} className="size-4 accent-primary" />
          {copy.notAssessed}
        </label>
      )}
    </fieldset>
  )
}
