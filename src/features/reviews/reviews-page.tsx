import { useEffect, useState } from "react"
import { ArrowUpRight, MapPin, NotebookPen, Plus, ShieldCheck, Star } from "lucide-react"
import { Button } from "@/components/ui/button"
import { AppHeader } from "@/features/profile/app-header"
import { buildRouteHash } from "@/app/use-hash-route"
import { fetchPlaceDetails, googleMapsLink, hasMapsConfiguration } from "./google-maps"
import type { PlaceReview, SelectedPlace } from "./review-data"
import { PhotoPreview } from "./review-photos"
import { reviewRepository } from "./review-repository"

function ReviewCard({ review }: { review: PlaceReview }) {
  const [place, setPlace] = useState<SelectedPlace | null>(null)
  const [detailsFailed, setDetailsFailed] = useState(false)
  useEffect(() => {
    if (!hasMapsConfiguration()) return
    let cancelled = false
    fetchPlaceDetails(review.placeId).then((details) => {
      if (!cancelled) setPlace(details)
    }).catch(() => { if (!cancelled) setDetailsFailed(true) })
    return () => { cancelled = true }
  }, [review.placeId])

  return (
    <article className="space-y-4 rounded-3xl border border-border bg-background p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-border bg-warm-white p-4">
        <div><h2 className="text-xl font-bold">{place?.name || "Saved place"}</h2>{place && <p className="mt-1 text-sm text-muted-foreground">{place.address}</p>}{place && <p translate="no" className="mt-2 whitespace-nowrap text-xs font-normal text-[#5e5e5e]">Google Maps</p>}</div>
        <a href={googleMapsLink(review.placeId)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg py-2 text-xs font-bold underline underline-offset-4">View on Google Maps<ArrowUpRight aria-hidden="true" className="size-4" /></a>
      </div>
      {detailsFailed && <p className="text-xs text-muted-foreground">Place details are unavailable. You can still open this place in Google Maps.</p>}
      <p className="text-xs text-muted-foreground">Reviewed {new Intl.DateTimeFormat("en-CA", { dateStyle: "medium" }).format(new Date(review.createdAt))}</p>
      <dl className="flex flex-wrap gap-3 text-sm">
        <div className="rounded-xl bg-muted px-3 py-2"><dt className="flex items-center gap-1 text-xs text-muted-foreground"><Star aria-hidden="true" className="size-3" />Overall</dt><dd className="mt-1 font-bold">{review.overallRating}/5</dd></div>
        <div className="rounded-xl bg-selected px-3 py-2"><dt className="flex items-center gap-1 text-xs text-muted-foreground"><ShieldCheck aria-hidden="true" className="size-3" />Allergy accommodation</dt><dd className="mt-1 font-bold">{review.allergyRating === null ? "Not assessed" : `${review.allergyRating}/5`}</dd></div>
      </dl>
      <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{review.text}</p>
      {review.photos.length > 0 && <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{review.photos.map((photo, index) => <PhotoPreview key={photo.id} photo={photo} index={index} />)}</div>}
      {review.tags.length > 0 && <ul aria-label="Review tags" className="flex flex-wrap gap-2">{review.tags.map((tag) => <li key={tag.toLowerCase()} className="max-w-full break-words rounded-full bg-muted px-3 py-1.5 text-xs font-semibold">{tag}</li>)}</ul>}
    </article>
  )
}

export function ReviewsPage({ profileId }: { profileId: string }) {
  const [reviews, setReviews] = useState<PlaceReview[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let cancelled = false
    reviewRepository.list(profileId).then((saved) => {
      if (!cancelled) { setReviews(saved); setLoading(false) }
    }).catch((cause: unknown) => {
      if (!cancelled) { setError(cause instanceof Error ? cause.message : "Reviews could not be loaded."); setLoading(false) }
    })
    return () => { cancelled = true }
  }, [profileId, attempt])

  return (
    <main className="phone-panel space-y-6" dir="ltr" lang="en">
      <AppHeader homeHref={buildRouteHash("profile", profileId)} trailingText="Your places, your perspective" />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><p className="eyebrow">Your place journal</p><h1 className="mt-2 text-3xl font-bold tracking-tight">My reviews</h1><p className="mt-2 text-sm text-muted-foreground">Good finds. Honest experiences. All in one place.</p></div>
        <Button asChild><a href={buildRouteHash("places", profileId)}><Plus aria-hidden="true" className="size-4" />Write a review</a></Button>
      </div>
      <p className="flex items-start gap-2 rounded-2xl bg-warm-white p-4 text-xs leading-relaxed text-muted-foreground"><NotebookPen aria-hidden="true" className="size-4 shrink-0" />Reviews and photos are saved only in this browser on this device. They aren’t shared with other users or Google, and clearing browser data removes them.</p>
      {loading && <p role="status" className="text-sm text-muted-foreground">Loading your reviews…</p>}
      {error && <div role="alert" className="space-y-3 rounded-2xl bg-nut-panel p-4 text-sm text-alert"><p>{error}</p><Button variant="outline" onClick={() => { setError(""); setLoading(true); setAttempt((current) => current + 1) }}>Try again</Button></div>}
      {!loading && !error && reviews.length === 0 && (
        <div className="grid justify-items-center gap-4 rounded-3xl border border-dashed border-border bg-warm-white px-5 py-16 text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-selected"><MapPin aria-hidden="true" className="size-6" /></span>
          <h2 className="text-xl font-bold">Every place has a story</h2><p className="max-w-sm text-sm leading-relaxed text-muted-foreground">Start with somewhere you’ve visited. Rate your experience and keep the details you’ll want to remember.</p>
          <Button asChild><a href={buildRouteHash("places", profileId)}>Review your first place</a></Button>
        </div>
      )}
      {!error && <div className="space-y-4">{reviews.map((review) => <ReviewCard key={review.id} review={review} />)}</div>}
    </main>
  )
}
