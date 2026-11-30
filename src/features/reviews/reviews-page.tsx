import { useEffect, useState } from "react"
import { ArrowUpRight, MapPin, NotebookPen, Plus, ShieldCheck, Star } from "lucide-react"
import { Button } from "@/components/ui/button"
import { AppHeader } from "@/features/profile/app-header"
import { buildRouteHash } from "@/app/use-hash-route"
import { translations, type SupportedLanguage } from "@/features/profile/translations"
import { fetchPlaceDetails, googleMapsLink, hasMapsConfiguration } from "./google-maps"
import { reviewCopy, type ReviewCopy } from "./review-copy"
import { toReviewErrorCode, type PlaceReview, type ReviewErrorCode, type SelectedPlace } from "./review-data"
import { PhotoPreview } from "./review-photos"
import { reviewRepository } from "./review-repository"

interface ReviewCardProps {
  review: PlaceReview
  copy: ReviewCopy
  locale: string
}

function ReviewCard({ review, copy, locale }: ReviewCardProps) {
  const [place, setPlace] = useState<SelectedPlace | null>(null)
  const [detailsFailed, setDetailsFailed] = useState(false)
  const reviewedDate = new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(review.createdAt))

  useEffect(() => {
    if (!hasMapsConfiguration()) return
    let cancelled = false
    fetchPlaceDetails(review.placeId).then((details) => {
      if (!cancelled) setPlace(details)
    }).catch((cause: unknown) => {
      console.warn("Bala could not load place details.", cause)
      if (!cancelled) setDetailsFailed(true)
    })
    return () => { cancelled = true }
  }, [review.placeId])

  return (
    <article className="space-y-4 rounded-3xl border border-border bg-background p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-border bg-warm-white p-4">
        <div>
          <h2 className="text-xl font-bold">{place?.name || copy.savedPlace}</h2>
          {place && <p className="mt-1 text-sm text-muted-foreground">{place.address}</p>}
          {place && <p translate="no" className="mt-2 whitespace-nowrap text-xs font-normal text-[#5e5e5e]">Google Maps</p>}
        </div>
        <a href={googleMapsLink(review.placeId)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg py-2 text-xs font-bold underline underline-offset-4">
          {copy.viewOnMaps}<ArrowUpRight aria-hidden="true" className="size-4 rtl:-scale-x-100" />
        </a>
      </div>
      {detailsFailed && <p className="text-xs text-muted-foreground">{copy.placeDetailsUnavailable}</p>}
      <p className="text-xs text-muted-foreground">{copy.reviewedOn(reviewedDate)}</p>
      <dl className="flex flex-wrap gap-3 text-sm">
        <div className="rounded-xl bg-muted px-3 py-2">
          <dt className="flex items-center gap-1 text-xs text-muted-foreground"><Star aria-hidden="true" className="size-3" />{copy.overall}</dt>
          <dd className="mt-1 font-bold"><bdi>{review.overallRating}/5</bdi></dd>
        </div>
        <div className="rounded-xl bg-selected px-3 py-2">
          <dt className="flex items-center gap-1 text-xs text-muted-foreground"><ShieldCheck aria-hidden="true" className="size-3" />{copy.allergyAccommodation}</dt>
          <dd className="mt-1 font-bold">{review.allergyRating === null ? copy.notAssessed : <bdi>{review.allergyRating}/5</bdi>}</dd>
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
          {review.tags.map((tag) => <li key={tag.toLowerCase()} dir="auto" className="max-w-full break-words rounded-full bg-muted px-3 py-1.5 text-xs font-semibold">{tag}</li>)}
        </ul>
      )}
    </article>
  )
}

interface ReviewsPageProps {
  profileId: string
  language: SupportedLanguage
  onLanguageChange: (language: SupportedLanguage) => void
}

export function ReviewsPage({ profileId, language, onLanguageChange }: ReviewsPageProps) {
  const copy = reviewCopy[language]
  const { direction, locale } = translations[language]
  const [reviews, setReviews] = useState<PlaceReview[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<ReviewErrorCode | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    reviewRepository.list(profileId).then((saved) => {
      if (!cancelled) { setReviews(saved); setLoading(false) }
    }).catch((cause: unknown) => {
      console.error("Bala could not load reviews.", cause)
      if (!cancelled) { setError(toReviewErrorCode(cause, "loadFailed")); setLoading(false) }
    })
    return () => { cancelled = true }
  }, [profileId, attempt])

  function retry() {
    setError(null)
    setLoading(true)
    setAttempt((current) => current + 1)
  }

  return (
    <main className="phone-panel space-y-6" dir={direction}>
      <AppHeader homeHref={buildRouteHash("profile", profileId)} language={language} onLanguageChange={onLanguageChange} />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">{copy.reviewsEyebrow}</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">{copy.reviewsHeading}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{copy.reviewsIntro}</p>
        </div>
        <Button asChild><a href={buildRouteHash("places", profileId)}><Plus aria-hidden="true" className="size-4" />{copy.writeReview}</a></Button>
      </div>
      <p className="flex items-start gap-2 rounded-2xl bg-warm-white p-4 text-xs leading-relaxed text-muted-foreground">
        <NotebookPen aria-hidden="true" className="size-4 shrink-0" />{copy.localOnlyNotice}
      </p>
      {loading && <p role="status" className="text-sm text-muted-foreground">{copy.loadingReviews}</p>}
      {error && (
        <div role="alert" className="space-y-3 rounded-2xl bg-nut-panel p-4 text-sm text-alert">
          <p>{copy.errors[error]}</p>
          <Button variant="outline" onClick={retry}>{copy.tryAgain}</Button>
        </div>
      )}
      {!loading && !error && reviews.length === 0 && (
        <div className="grid justify-items-center gap-4 rounded-3xl border border-dashed border-border bg-warm-white px-5 py-16 text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-selected"><MapPin aria-hidden="true" className="size-6" /></span>
          <h2 className="text-xl font-bold">{copy.emptyHeading}</h2>
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">{copy.emptyBody}</p>
          <Button asChild><a href={buildRouteHash("places", profileId)}>{copy.reviewFirstPlace}</a></Button>
        </div>
      )}
      {!error && <div className="space-y-4">{reviews.map((review) => <ReviewCard key={review.id} review={review} copy={copy} locale={locale} />)}</div>}
    </main>
  )
}
