import { useState, type FormEvent } from "react"
import { MapPin } from "lucide-react"
import { Button } from "@/components/ui/button"
import { MAX_REVIEW_LENGTH, normalizeTags, validateReview, type ReviewDraft, type ReviewPhoto, type SelectedPlace } from "./review-data"
import { ReviewPhotos } from "./review-photos"
import { ReviewTags } from "./review-tags"
import { StarRating } from "./star-rating"

interface ReviewFormProps {
  place: SelectedPlace | null
  onSave: (draft: ReviewDraft) => Promise<void>
}

export function ReviewForm({ place, onSave }: ReviewFormProps) {
  const [overallRating, setOverallRating] = useState<number | null>(null)
  const [allergyRating, setAllergyRating] = useState<number | null>(null)
  const [text, setText] = useState("")
  const [tags, setTags] = useState<string[]>([])
  const [pendingTag, setPendingTag] = useState("")
  const [photos, setPhotos] = useState<ReviewPhoto[]>([])
  const [photosBusy, setPhotosBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (saving || photosBusy) return
    setError("")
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
      setError(cause instanceof Error ? cause.message : "Your review could not be saved. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="rounded-3xl border border-border bg-background p-5 sm:p-6" aria-labelledby="review-heading">
      <h2 id="review-heading" className="text-xl font-bold">Review your visit</h2>
      <p className="mt-1 text-sm text-muted-foreground">The details that make a difference.</p>
      <div className="my-5 flex items-start gap-3 rounded-2xl bg-muted p-4" aria-live="polite">
        <MapPin aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        <div>{place ? <><p className="font-bold">{place.name}</p><p className="mt-1 text-xs text-muted-foreground">{place.address}</p><p translate="no" className="mt-2 whitespace-nowrap text-xs font-normal text-[#5e5e5e]">Google Maps</p></> : <p className="text-sm text-muted-foreground">Choose a place above to attach your review.</p>}</div>
      </div>
      <form onSubmit={(event) => { void submit(event) }} noValidate className="space-y-5">
        <fieldset disabled={saving} className="min-w-0 space-y-5">
          <StarRating label="Overall rating" name="overall-rating" value={overallRating} onChange={setOverallRating} />
          <div className="space-y-2 rounded-2xl border border-primary/15 bg-selected/50 p-4">
            <StarRating label="Allergy accommodation" name="allergy-rating" value={allergyRating} onChange={setAllergyRating} optional />
            <p className="text-xs leading-relaxed text-muted-foreground">How well did they accommodate your needs? Leave unassessed if you didn’t discuss allergies on this visit.</p>
          </div>
          <div className="space-y-2">
            <label htmlFor="review-text" className="block text-sm font-bold">Written review <span className="text-muted-foreground">*</span></label>
            <textarea id="review-text" className="review-input min-h-36 resize-y" value={text} maxLength={MAX_REVIEW_LENGTH} placeholder="What was your experience? What would you want to remember for next time?" aria-describedby="review-length" onChange={(event) => setText(event.target.value)} />
            <p id="review-length" className="text-end text-xs text-muted-foreground">{text.length.toLocaleString("en")}/2,000</p>
          </div>
          <ReviewPhotos photos={photos} onChange={setPhotos} onBusyChange={setPhotosBusy} />
          <ReviewTags tags={tags} pending={pendingTag} onPendingChange={setPendingTag} onChange={setTags} />
        </fieldset>
        {error && <p role="alert" className="rounded-xl bg-nut-panel p-3 text-sm text-alert">{error}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={saving || photosBusy}>{saving ? "Saving review…" : "Save review"}</Button>
        <p className="text-center text-xs leading-relaxed text-muted-foreground">Saved on this device. Your review won’t be posted to Google.</p>
      </form>
    </section>
  )
}
