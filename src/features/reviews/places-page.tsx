import { useState } from "react"
import { buildRouteHash } from "@/app/use-hash-route"
import { AppHeader } from "@/features/profile/app-header"
import type { ReviewDraft, SelectedPlace } from "./review-data"
import { PlacePicker } from "./place-picker"
import { ReviewForm } from "./review-form"
import { reviewRepository } from "./review-repository"

export function PlacesPage({ profileId, onSaved }: { profileId: string; onSaved: () => void }) {
  const [place, setPlace] = useState<SelectedPlace | null>(null)
  async function saveReview(draft: ReviewDraft) {
    await reviewRepository.save(profileId, draft)
    onSaved()
  }
  return (
    <main className="phone-panel space-y-6" dir="ltr" lang="en">
      <AppHeader homeHref={buildRouteHash("profile", profileId)} trailingText="Find a place. Share your experience." />
      <div><p className="eyebrow">Out in the world</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Places & experiences</h1><p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">A memorable meal, a thoughtful team, a place worth returning to. Keep your experiences close.</p></div>
      <PlacePicker onSelect={setPlace} />
      <div className="review-layout">
        <ReviewForm place={place} onSave={saveReview} />
        <aside className="space-y-4 rounded-3xl bg-warm-white p-5 sm:p-6">
          <p className="eyebrow">A little detail goes a long way</p><h2 className="text-lg font-bold">What stood out?</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">Tell the story of your visit. Did staff listen, answer questions, or help you find something that worked for you?</p>
          <p className="text-sm leading-relaxed text-muted-foreground">Use tags to remember the things that matter, like “Knowledgeable staff”, “Date night”, or “Would return”.</p>
          <div className="border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">Allergy accommodation reflects your experience on that visit. Leave it unassessed when it doesn’t apply.</div>
        </aside>
      </div>
    </main>
  )
}
