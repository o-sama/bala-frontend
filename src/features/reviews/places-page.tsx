import { useState } from "react"
import { buildRouteHash } from "@/app/use-hash-route"
import { AppHeader } from "@/features/profile/app-header"
import { translations, type SupportedLanguage } from "@/features/profile/translations"
import { reviewCopy } from "./review-copy"
import type { ReviewDraft, SelectedPlace } from "./review-data"
import { PlacePicker } from "./place-picker"
import { ReviewForm } from "./review-form"
import { reviewRepository } from "./review-repository"

interface PlacesPageProps {
  profileId: string
  language: SupportedLanguage
  onLanguageChange: (language: SupportedLanguage) => void
  onSaved: () => void
}

export function PlacesPage({ profileId, language, onLanguageChange, onSaved }: PlacesPageProps) {
  const copy = reviewCopy[language]
  const [place, setPlace] = useState<SelectedPlace | null>(null)

  async function saveReview(draft: ReviewDraft) {
    await reviewRepository.save(profileId, draft)
    onSaved()
  }

  return (
    <main className="phone-panel space-y-6" dir={translations[language].direction}>
      <AppHeader homeHref={buildRouteHash("profile", profileId)} language={language} onLanguageChange={onLanguageChange} />
      <div>
        <p className="eyebrow">{copy.placesEyebrow}</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">{copy.placesHeading}</h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">{copy.placesIntro}</p>
      </div>
      <PlacePicker onSelect={setPlace} language={language} />
      <div className="review-layout">
        <ReviewForm place={place} onSave={saveReview} language={language} />
        <aside className="space-y-4 rounded-3xl bg-warm-white p-5 sm:p-6">
          <p className="eyebrow">{copy.tipsEyebrow}</p>
          <h2 className="text-lg font-bold">{copy.tipsHeading}</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">{copy.tipsStory}</p>
          <p className="text-sm leading-relaxed text-muted-foreground">{copy.tipsTags}</p>
          <p className="border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">{copy.tipsAllergy}</p>
        </aside>
      </div>
    </main>
  )
}
