import { ShieldAlert, TriangleAlert, UtensilsCrossed } from "lucide-react"

import { bookingCopy } from "@/features/profile/booking-copy"
import { FoodIcon } from "@/features/profile/food-icon"
import type { Food } from "@/features/profile/profile-data"
import { translations, type SupportedLanguage } from "@/features/profile/translations"
import { IconTile } from "@/components/bala/icon-tile"
import { OriginalLanguageMarker } from "@/features/profile/original-language-marker"

interface StaffAllergyBoardProps {
  foods: Food[]
  /** Owner-entered foods outside the catalogue, already localized. */
  customAllergies: { id: string; text: string; language: string }[]
  language: SupportedLanguage
}

/** Kitchen allergy ticket: red header, large condensed food names, perforated rows and a torn edge. */
export function StaffAllergyBoard({ foods, customAllergies, language }: StaffAllergyBoardProps) {
  const copy = translations[language]

  return (
    <div className="ticket-shadow">
      <section className="ticket" aria-labelledby="strict-allergies-heading">
        <header className="rounded-t-2xl bg-alert-strong px-5 py-4 text-white">
          <h2 id="strict-allergies-heading" className="flex items-center gap-3 text-2xl font-bold leading-tight font-stretch-[85%]">
            <ShieldAlert aria-hidden="true" className="size-7 shrink-0" />
            {copy.staffAllergiesHeading}
          </h2>
        </header>
        <ul className="grid grid-cols-1 px-3 min-[22rem]:grid-cols-2">
          {foods.map((food) => (
            <li key={food.id} className="flex min-w-0 items-center gap-3 border-b border-dashed border-border px-2 py-3">
              <FoodIcon foodId={food.id} className="size-9" />
              <div className="min-w-0">
                <p className="ticket-food">{copy.foods[food.id]}</p>
                <p className="text-xs font-medium text-muted-foreground">{copy.families[food.familyId]}</p>
              </div>
            </li>
          ))}
          {customAllergies.map((allergy) => (
            <li key={allergy.id} className="flex min-w-0 items-center gap-3 border-b border-dashed border-border px-2 py-3">
              <IconTile>
                <UtensilsCrossed />
              </IconTile>
              <div className="min-w-0">
                <p className="ticket-food" lang={allergy.language} dir="auto">{allergy.text}</p>
                <p className="text-xs font-medium text-muted-foreground">{bookingCopy[language].otherAllergies}</p>
                <OriginalLanguageMarker sourceLanguage={allergy.language} viewerLanguage={language} />
              </div>
            </li>
          ))}
        </ul>
        <p className="flex items-center gap-2 px-5 pb-3 pt-4 text-xl font-bold leading-tight text-alert">
          <TriangleAlert aria-hidden="true" className="size-6 shrink-0" />
          {copy.staffAvoidanceInstruction}
        </p>
      </section>
    </div>
  )
}
