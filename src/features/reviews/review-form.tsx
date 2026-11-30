import { useState, type FormEvent } from "react"
import { MapPin, ShieldCheck, Star } from "lucide-react"
import { IconTile } from "@/components/bala/icon-tile"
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
  type PlaceReview,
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
  /** When set, the form edits this saved review instead of creating a new one. */
  initial?: PlaceReview
  onCancel?: () => void
}

function toDraftPlace(place: SelectedPlace | null): Pick<ReviewDraft, "placeId" | "manualPlace"> {
  if (place?.source === "manual") return { placeId: "", manualPlace: { name: place.name, address: place.address } }
  return { placeId: place?.id || "" }
}

export function ReviewForm({ place, onSave, language, initial, onCancel }: ReviewFormProps) {
  const copy = reviewCopy[language]
  const numberFormat = new Intl.NumberFormat(translations[language].locale)
  const isEditing = Boolean(initial)
  const [overallRating, setOverallRating] = useState<number | null>(initial?.overallRating ?? null)
  const [allergyRating, setAllergyRating] = useState<number | null>(initial?.allergyRating ?? null)
  const [text, setText] = useState(initial?.text ?? "")
  const [tags, setTags] = useState<string[]>(initial?.tags ?? [])
  const [pendingTag, setPendingTag] = useState("")
  const [photos, setPhotos] = useState<ReviewPhoto[]>(initial?.photos ?? [])
  const [photosBusy, setPhotosBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<ReviewErrorCode | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (saving || photosBusy) return
    setError(null)
    const draft: ReviewDraft = {
      ...toDraftPlace(place), overallRating: overallRating ?? 0, allergyRating,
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
    <section className="rounded-2xl border border-border bg-card" aria-labelledby="review-heading">
      <header className="border-b border-border px-5 py-4 sm:px-6">
        <h2 id="review-heading" className="text-lg font-bold">{isEditing ? copy.editHeading : copy.formHeading}</h2>
        {!isEditing && <p className="mt-0.5 text-sm text-muted-foreground">{copy.formIntro}</p>}
      </header>
      <div className="flex items-center gap-3 border-b border-border px-5 py-4 sm:px-6" aria-live="polite">
        <IconTile tone={place ? "selected" : "neutral"}><MapPin /></IconTile>
        {place ? (
          <div className="min-w-0">
            <p className="font-semibold" dir="auto">{place.name}</p>
            {place.address && <p className="text-sm text-muted-foreground" dir="auto">{place.address}</p>}
            {/* Google's attribution guidance: neutral grey text on light backgrounds, white on dark. */}
            {place.source === "google" && <p translate="no" className="mt-1 whitespace-nowrap text-xs font-normal text-[#5e5e5e] dark:text-white/80">Google Maps</p>}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{copy.choosePlacePrompt}</p>
        )}
      </div>
      <form onSubmit={(event) => { void submit(event) }} noValidate className="space-y-5 px-5 py-5 sm:px-6">
        {/* Allergy accommodation leads: it is the rating Bala exists for. */}
        <fieldset disabled={saving} className="min-w-0 space-y-6 divide-y divide-border [&>*:not(:last-child)]:pb-6">
          <StarRating
            label={copy.allergyAccommodation}
            name="allergy-rating"
            value={allergyRating}
            onChange={setAllergyRating}
            optional
            copy={copy}
            icon={<IconTile tone="selected"><ShieldCheck /></IconTile>}
            hint={copy.allergyHint}
          />
          <StarRating
            label={copy.overallRating}
            name="overall-rating"
            value={overallRating}
            onChange={setOverallRating}
            copy={copy}
            icon={<IconTile><Star /></IconTile>}
          />
          <div className="space-y-2">
            <label htmlFor="review-text" className="block text-sm font-semibold">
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
        <div className="space-y-2 border-t border-border pt-5">
          <div className="flex gap-2">
            {onCancel && <Button type="button" variant="outline" size="lg" onClick={onCancel} disabled={saving}>{copy.cancel}</Button>}
            <Button type="submit" size="lg" className="flex-1" disabled={saving || photosBusy}>
              {saving ? copy.savingReview : isEditing ? copy.saveChanges : copy.saveReview}
            </Button>
          </div>
          <p className="text-center text-xs leading-relaxed text-muted-foreground">{copy.savedLocally}</p>
        </div>
      </form>
    </section>
  )
}
