import { ShieldAlert } from "lucide-react"

import { bookingCopy } from "@/features/profile/booking-copy"
import { getCustomFoodAllergies } from "@/features/profile/custom-food-allergies"
import { FoodIcon } from "@/features/profile/food-icon"
import { groupSelectedFoods, type PublicProfile } from "@/features/profile/profile-data"
import { translations, type SupportedLanguage } from "@/features/profile/translations"
import { OriginalLanguageMarker } from "@/features/profile/original-language-marker"

interface FoodAllergyBoardProps {
  profile: PublicProfile
  language: SupportedLanguage
}

// break-word (not the panel's "anywhere") keeps short words like "Arachides" whole while still wrapping long ones.
const chipClassName = "inline-flex min-h-11 max-w-full items-center gap-2 rounded-xl bg-muted py-1 pe-3 ps-1 text-[1.05rem] font-bold leading-tight tracking-tight font-stretch-[88%] [overflow-wrap:break-word] @[34rem]/allergies:text-lg"

/** Every strict food allergy in one card: one row per family, labelled once, with each food as a chip. */
export function FoodAllergyBoard({ profile, language }: FoodAllergyBoardProps) {
  const copy = translations[language]
  const groups = groupSelectedFoods(profile.selectedFoodIds)
  const customAllergies = getCustomFoodAllergies(profile, language)
  if (groups.length === 0 && customAllergies.length === 0) return null

  return (
    <section aria-labelledby="food-allergy-board-heading" className="@container/allergies overflow-hidden rounded-2xl border border-border bg-card">
      {/* Same red header as the staff ticket, so both views read as one object. */}
      <header className="bg-alert-strong px-5 py-3.5 text-white">
        <h2 id="food-allergy-board-heading" className="flex items-center gap-2.5 text-xl font-bold leading-tight font-stretch-[88%]">
          <ShieldAlert aria-hidden="true" className="size-6 shrink-0" />
          {copy.staffAllergiesHeading}
        </h2>
      </header>
      <dl className="divide-y divide-border">
        {groups.map((group) => (
          <div key={group.familyId} className="grid gap-2 px-5 py-3 @[18rem]/allergies:grid-cols-[6.5rem_minmax(0,1fr)] @[18rem]/allergies:items-center @[34rem]/allergies:grid-cols-[8.5rem_minmax(0,1fr)]">
            <dt className="text-sm font-semibold leading-tight text-muted-foreground">{copy.families[group.familyId]}</dt>
            <dd className="m-0 flex flex-wrap gap-2">
              {group.foods.map((food) => (
                <span key={food.id} className={chipClassName}>
                  <FoodIcon foodId={food.id} className="size-8 @[34rem]/allergies:size-9" />
                  <span className="min-w-0">{copy.foods[food.id]}</span>
                </span>
              ))}
            </dd>
          </div>
        ))}
        {customAllergies.length > 0 && (
          <div className="grid gap-2 px-5 py-3 @[18rem]/allergies:grid-cols-[6.5rem_minmax(0,1fr)] @[18rem]/allergies:items-center @[34rem]/allergies:grid-cols-[8.5rem_minmax(0,1fr)]">
            <dt className="text-sm font-semibold leading-tight text-muted-foreground">{bookingCopy[language].otherAllergies}</dt>
            <dd className="m-0 flex flex-wrap gap-2">
              {customAllergies.map((allergy) => (
                <span key={allergy.id} className="inline-flex max-w-full flex-col gap-1">
                  <span lang={allergy.language} dir="auto" className={`${chipClassName} ps-3`}>{allergy.text}</span>
                  <OriginalLanguageMarker sourceLanguage={allergy.language} viewerLanguage={language} className="ps-1" />
                </span>
              ))}
            </dd>
          </div>
        )}
      </dl>
    </section>
  )
}
