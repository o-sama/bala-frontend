import { useEffect, useState } from "react"
import { ArrowUpRight, MapPin, PenLine, ShieldCheck, Star, Trash2 } from "lucide-react"

import { IconTile } from "@/components/bala/icon-tile"
import { Notice } from "@/components/bala/notice"
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { buttonVariants } from "@/components/ui/button-variants"
import type { SupportedLanguage } from "@/features/profile/translations"
import { fetchPlaceDetails, googleMapsLink, hasMapsConfiguration } from "./google-maps"
import { RatingStars } from "./rating-stars"
import { reviewCopy } from "./review-copy"
import { toReviewErrorCode, type PlaceReview, type ReviewDraft, type ReviewErrorCode, type SelectedPlace } from "./review-data"
import { ReviewForm } from "./review-form"
import { PhotoPreview } from "./review-photos"

interface ReviewCardProps {
  review: PlaceReview
  language: SupportedLanguage
  locale: string
  editing: boolean
  onEditingChange: (editing: boolean) => void
  onUpdate: (draft: ReviewDraft) => Promise<void>
  onDelete: () => Promise<void>
}

/** Google details stay in memory; manual places are user-authored and stored with the review. */
function useReviewPlace(review: PlaceReview) {
  const [googlePlace, setGooglePlace] = useState<SelectedPlace | null>(null)
  const [detailsFailed, setDetailsFailed] = useState(false)

  useEffect(() => {
    if (review.manualPlace || !review.placeId || !hasMapsConfiguration()) return
    let cancelled = false
    fetchPlaceDetails(review.placeId).then((details) => {
      if (!cancelled) setGooglePlace(details)
    }).catch((cause: unknown) => {
      console.warn("Bala could not load place details.", cause)
      if (!cancelled) setDetailsFailed(true)
    })
    return () => { cancelled = true }
  }, [review.manualPlace, review.placeId])

  const place: SelectedPlace | null = review.manualPlace
    ? { id: "", name: review.manualPlace.name, address: review.manualPlace.address, source: "manual" }
    : googlePlace
  return { place, detailsFailed }
}

export function ReviewCard({ review, language, locale, editing, onEditingChange, onUpdate, onDelete }: ReviewCardProps) {
  const copy = reviewCopy[language]
  const { place, detailsFailed } = useReviewPlace(review)
  const [actionError, setActionError] = useState<ReviewErrorCode | null>(null)
  const [deleting, setDeleting] = useState(false)
  const formatDate = (iso: string) => new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(iso))
  const isGoogle = !review.manualPlace && Boolean(review.placeId)
  const headingId = `review-${review.id}-place`

  if (editing) {
    return (
      <ReviewForm
        language={language}
        initial={review}
        place={place ?? { id: review.placeId, name: copy.savedPlace, address: "", source: "google" }}
        onSave={async (draft) => { await onUpdate(draft); onEditingChange(false) }}
        onCancel={() => onEditingChange(false)}
      />
    )
  }

  async function confirmDelete() {
    setActionError(null)
    setDeleting(true)
    try {
      await onDelete()
    } catch (cause) {
      console.error("Bala could not delete the review.", cause)
      setActionError(toReviewErrorCode(cause, "deleteFailed"))
      setDeleting(false)
    }
  }

  return (
    <article className="flex flex-col rounded-2xl border border-border bg-card" aria-labelledby={headingId}>
      <header className="flex items-start gap-3 border-b border-border px-5 py-4">
        <IconTile tone="selected"><MapPin /></IconTile>
        <div className="min-w-0 flex-1">
          <h2 id={headingId} className="text-lg font-bold leading-snug" dir={place ? "auto" : undefined}>{place?.name || copy.savedPlace}</h2>
          {place?.address && <p className="text-sm text-muted-foreground" dir="auto">{place.address}</p>}
          {place?.source === "google" && <p translate="no" className="mt-1 whitespace-nowrap text-xs font-normal text-[#5e5e5e] dark:text-white/80">Google Maps</p>}
          {detailsFailed && <p className="mt-1 text-xs text-muted-foreground">{copy.placeDetailsUnavailable}</p>}
        </div>
      </header>
      <div className="flex-1 space-y-4 px-5 py-4">
        {/* Allergy accommodation first, matching the form: it is the rating Bala is for. */}
        <dl className="grid gap-2 text-sm min-[22rem]:grid-cols-2">
          <div className="rounded-xl bg-selected px-3 py-2.5">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><ShieldCheck aria-hidden="true" className="size-3.5 text-primary" />{copy.allergyAccommodation}</dt>
            <dd className="mt-1 font-semibold">{review.allergyRating === null ? copy.notAssessed : <RatingStars value={review.allergyRating} />}</dd>
          </div>
          <div className="rounded-xl bg-muted px-3 py-2.5">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Star aria-hidden="true" className="size-3.5" />{copy.overall}</dt>
            <dd className="mt-1 font-semibold"><RatingStars value={review.overallRating} /></dd>
          </div>
        </dl>
        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed" dir="auto">{review.text}</p>
        {review.photos.length > 0 && (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {review.photos.map((photo, index) => <PhotoPreview key={photo.id} photo={photo} alt={copy.photoAlt(index + 1)} />)}
          </div>
        )}
        {review.tags.length > 0 && (
          <ul aria-label={copy.tagsListLabel} className="flex flex-wrap gap-2">
            {review.tags.map((tag) => <li key={tag.toLowerCase()} dir="auto" className="max-w-full rounded-full bg-muted px-3 py-1 text-sm font-medium [overflow-wrap:anywhere]">{tag}</li>)}
          </ul>
        )}
        {actionError && <Notice tone="danger" emphasis="soft">{copy.errors[actionError]}</Notice>}
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-border px-5 py-3">
        <p className="text-xs text-muted-foreground">
          {copy.reviewedOn(formatDate(review.createdAt))}
          {review.updatedAt && <> · {copy.editedOn(formatDate(review.updatedAt))}</>}
        </p>
        <div className="-me-2 flex flex-wrap items-center gap-1">
          {isGoogle && (
            <a href={googleMapsLink(review.placeId)} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "ghost", size: "sm", className: "text-xs" })}>
              {copy.viewOnMaps}<ArrowUpRight aria-hidden="true" className="size-4 rtl:-scale-x-100" />
            </a>
          )}
          <Button variant="ghost" size="sm" className="text-xs" onClick={() => onEditingChange(true)} aria-describedby={headingId}>
            <PenLine aria-hidden="true" className="size-4" />{copy.editReview}
          </Button>
          <AlertDialog>
            <AlertDialogTrigger className={buttonVariants({ variant: "ghost", size: "sm", className: "text-xs text-alert" })} aria-describedby={headingId}>
              <Trash2 aria-hidden="true" className="size-4" />{copy.deleteReview}
            </AlertDialogTrigger>
            <AlertDialogContent>
              <div className="space-y-1.5">
                <AlertDialogTitle>{copy.deleteTitle}</AlertDialogTitle>
                <AlertDialogDescription>{copy.deleteBody}</AlertDialogDescription>
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                <AlertDialogClose className={buttonVariants({ variant: "outline" })}>{copy.cancel}</AlertDialogClose>
                <Button className="bg-alert-strong text-white hover:bg-alert-strong/90" disabled={deleting} onClick={() => { void confirmDelete() }}>
                  {copy.confirmDelete}
                </Button>
              </div>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </footer>
    </article>
  )
}
