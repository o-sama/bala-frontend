import { useState, type FormEvent } from "react"
import { MapPin } from "lucide-react"
import { Button } from "@/components/ui/button"
import { translations, type SupportedLanguage } from "@/features/profile/translations"
import { reviewCopy } from "./review-copy"
import {
  MAX_REVIEW_LENGTH,
  normalizeTags,
  toReviewErrorCode,
  validateReview,
  type ReviewDraft,
  type ReviewErrorCode,
  type ReviewPhoto,
  type SelectedPlace,
} from "./review-data"
import { ReviewPhotos } from "./review-photos"
import { ReviewTags } from "./review-tags"
import { StarRating } from "./star-rating"
import { Notice } from "@/components/bala/notice"

interface ReviewFormProps {
  place: SelectedPlace | null
  onSave: (draft: ReviewDraft) => Promise<void>
  language: SupportedLanguage
}

export function ReviewForm({ place, onSave, language }: ReviewFormProps) {
  const copy = reviewCopy[language]
  const numberFormat = new Intl.NumberFormat(translations[language].locale)
  const [overallRating, setOverallRating] = useState<number | null>(null)
  const [allergyRating, setAllergyRating] = useState<number | null>(null)
  const [text, setText] = useState("")
  const [tags, setTags] = useState<string[]>([])
  const [pendingTag, setPendingTag] = useState("")
  const [photos, setPhotos] = useState<ReviewPhoto[]>([])
  const [photosBusy, setPhotosBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<ReviewErrorCode | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (saving || photosBusy) return
    setError(null)
    const draft: ReviewDraft = {
      placeId: place?.id || "", overallRating: overallRating ?? 0, allergyRating,
      text, tags: normalizeTags([...tags, pendingTag]), photos,
    }
    const validation = validateReview(draft)
    if (validation) { setError(validation); return }
    setSaving(true)
    try {
      await onSave(draft)
    } catch (cause) {
      console.error("Bala could not save the review.", cause)
      setError(toReviewErrorCode(cause, "saveFailed"))
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-6" aria-labelledby="review-heading">
      <h2 id="review-heading" className="text-xl font-bold">{copy.formHeading}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{copy.formIntro}</p>
      <div className="my-5 flex items-start gap-3 rounded-2xl bg-muted p-4" aria-live="polite">
        <MapPin aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        {place ? (
          <div>
            <p className="font-bold">{place.name}</p>
            <p className="mt-1 text-xs text-muted-foreground">{place.address}</p>
            {/* Google's attribution guidance: neutral grey text on light backgrounds, white on dark. */}
            <p translate="no" className="mt-2 whitespace-nowrap text-xs font-normal text-[#5e5e5e] dark:text-white/80">Google Maps</p>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{copy.choosePlacePrompt}</p>
        )}
      </div>
      <form onSubmit={(event) => { void submit(event) }} noValidate className="space-y-5">
        <fieldset disabled={saving} className="min-w-0 space-y-5">
          <StarRating label={copy.overallRating} name="overall-rating" value={overallRating} onChange={setOverallRating} copy={copy} />
          <div className="space-y-2 rounded-2xl border border-primary/15 bg-selected/50 p-4">
            <StarRating label={copy.allergyAccommodation} name="allergy-rating" value={allergyRating} onChange={setAllergyRating} optional copy={copy} />
            <p className="text-xs leading-relaxed text-muted-foreground">{copy.allergyHint}</p>
          </div>
          <div className="space-y-2">
            <label htmlFor="review-text" className="block text-sm font-bold">
              {copy.writtenReview} <span className="text-muted-foreground">*</span>
            </label>
            <textarea
              id="review-text"
              className="review-input min-h-36 resize-y"
              value={text}
              maxLength={MAX_REVIEW_LENGTH}
              placeholder={copy.writtenPlaceholder}
              aria-describedby="review-length"
              onChange={(event) => setText(event.target.value)}
            />
            <p id="review-length" className="text-end text-xs text-muted-foreground">
              <bdi>{numberFormat.format(text.length)}/{numberFormat.format(MAX_REVIEW_LENGTH)}</bdi>
            </p>
          </div>
          <ReviewPhotos photos={photos} onChange={setPhotos} onBusyChange={setPhotosBusy} copy={copy} />
          <ReviewTags tags={tags} pending={pendingTag} onPendingChange={setPendingTag} onChange={setTags} copy={copy} />
        </fieldset>
        {error && <Notice tone="danger" emphasis="soft">{copy.errors[error]}</Notice>}
        <Button type="submit" size="lg" className="w-full" disabled={saving || photosBusy}>
          {saving ? copy.savingReview : copy.saveReview}
        </Button>
        <p className="text-center text-xs leading-relaxed text-muted-foreground">{copy.savedLocally}</p>
      </form>
    </section>
  )
}
