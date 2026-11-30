import { useEffect, useState } from "react"
import { MapPin, NotebookPen, Plus } from "lucide-react"

import { buildRouteHash } from "@/app/use-hash-route"
import { IconTile } from "@/components/bala/icon-tile"
import { Notice } from "@/components/bala/notice"
import { Button } from "@/components/ui/button"
import { buttonVariants } from "@/components/ui/button-variants"
import { translations, type SupportedLanguage } from "@/features/profile/translations"
import { ReviewCard } from "./review-card"
import { reviewCopy } from "./review-copy"
import { toReviewErrorCode, type PlaceReview, type ReviewErrorCode } from "./review-data"
import { reviewRepository } from "./review-repository"

interface ReviewsPageProps {
  profileId: string
  language: SupportedLanguage
}

export function ReviewsPage({ profileId, language }: ReviewsPageProps) {
  const copy = reviewCopy[language]
  const { direction, locale } = translations[language]
  const [reviews, setReviews] = useState<PlaceReview[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<ReviewErrorCode | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [editingId, setEditingId] = useState<string | null>(null)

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
    <main className="page space-y-6" dir={direction}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{copy.reviewsHeading}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{copy.reviewsIntro}</p>
        </div>
        <a href={buildRouteHash("places", profileId)} className={buttonVariants()}><Plus aria-hidden="true" className="size-4" />{copy.writeReview}</a>
      </div>
      <Notice role="note" emphasis="soft" icon={<NotebookPen aria-hidden="true" />} className="text-xs leading-relaxed">
        {copy.localOnlyNotice}
      </Notice>
      {loading && <Notice>{copy.loadingReviews}</Notice>}
      {error && (
        <Notice tone="danger" emphasis="soft" className="[&>div]:space-y-3">
          <p>{copy.errors[error]}</p>
          <Button variant="outline" onClick={retry}>{copy.tryAgain}</Button>
        </Notice>
      )}
      {!loading && !error && reviews.length === 0 && (
        <div className="grid justify-items-center gap-3 rounded-2xl border border-dashed border-border bg-card px-5 py-14 text-center">
          <IconTile tone="selected" size="lg"><MapPin /></IconTile>
          <h2 className="text-lg font-bold">{copy.emptyHeading}</h2>
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">{copy.emptyBody}</p>
          <a href={buildRouteHash("places", profileId)} className={buttonVariants({ className: "mt-2" })}>{copy.reviewFirstPlace}</a>
        </div>
      )}
      {!error && (
        <div className="grid items-start gap-4 wide:grid-cols-2">
          {reviews.map((review) => (
            <ReviewCard
              key={review.id}
              review={review}
              language={language}
              locale={locale}
              editing={editingId === review.id}
              onEditingChange={(editing) => setEditingId(editing ? review.id : null)}
              onUpdate={async (draft) => {
                const updated = await reviewRepository.update(profileId, review.id, draft)
                setReviews((current) => current.map((item) => (item.id === updated.id ? updated : item)))
              }}
              onDelete={async () => {
                await reviewRepository.remove(profileId, review.id)
                setReviews((current) => current.filter((item) => item.id !== review.id))
              }}
            />
          ))}
        </div>
      )}
    </main>
  )
}
