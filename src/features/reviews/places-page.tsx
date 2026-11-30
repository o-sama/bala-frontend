import { useState } from "react"
import { ChevronDown, Lightbulb } from "lucide-react"

import { IconTile } from "@/components/bala/icon-tile"
import { translations, type SupportedLanguage } from "@/features/profile/translations"
import { reviewCopy } from "./review-copy"
import type { ReviewDraft, SelectedPlace } from "./review-data"
import { PlacePicker } from "./place-picker"
import { ReviewForm } from "./review-form"
import { reviewRepository } from "./review-repository"

interface PlacesPageProps {
  profileId: string
  language: SupportedLanguage
  onSaved: () => void
}

export function PlacesPage({ profileId, language, onSaved }: PlacesPageProps) {
  const copy = reviewCopy[language]
  const [place, setPlace] = useState<SelectedPlace | null>(null)

  async function saveReview(draft: ReviewDraft) {
    await reviewRepository.save(profileId, draft)
    onSaved()
  }

  const tips = (
    <>
      <p>{copy.tipsStory}</p>
      <p>{copy.tipsTags}</p>
      <p className="border-t border-border pt-3 text-xs">{copy.tipsAllergy}</p>
    </>
  )

  return (
    <main className="page space-y-6" dir={translations[language].direction}>
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{copy.placesHeading}</h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">{copy.placesIntro}</p>
      </div>
      <PlacePicker onSelect={setPlace} language={language} />
      {/* On phones the tips collapse above the form; on wide screens they sit beside it. */}
      <details className="group rounded-2xl border border-border bg-card wide:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 font-semibold [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-2.5"><IconTile><Lightbulb /></IconTile>{copy.tipsHeading}</span>
          <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
        </summary>
        <div className="space-y-3 px-5 pb-5 text-sm leading-relaxed text-muted-foreground">{tips}</div>
      </details>
      <div className="review-layout">
        <ReviewForm place={place} onSave={saveReview} language={language} />
        <aside className="sticky top-20 hidden space-y-3 rounded-2xl border border-border bg-card p-5 text-sm leading-relaxed text-muted-foreground wide:block" aria-labelledby="review-tips-heading">
          <h2 id="review-tips-heading" className="flex items-center gap-2.5 text-base font-bold text-foreground">
            <IconTile><Lightbulb /></IconTile>
            {copy.tipsHeading}
          </h2>
          {tips}
        </aside>
      </div>
    </main>
  )
}
