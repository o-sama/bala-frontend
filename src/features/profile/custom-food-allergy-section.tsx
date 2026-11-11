import { ShieldAlert } from "lucide-react"

import { bookingCopy } from "@/features/profile/booking-copy"
import { getCustomFoodAllergies } from "@/features/profile/custom-food-allergies"
import type { PublicProfile } from "@/features/profile/profile-data"
import { translations, type SupportedLanguage } from "@/features/profile/translations"

interface CustomFoodAllergySectionProps {
  profile: PublicProfile
  language: SupportedLanguage
}

export function CustomFoodAllergySection({ profile, language }: CustomFoodAllergySectionProps) {
  const allergies = getCustomFoodAllergies(profile, language)
  if (allergies.length === 0) return null
  const copy = translations[language]

  return (
    <section className="overflow-hidden rounded-2xl border border-s-4 border-border border-s-primary bg-card shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5">
        <h2 className="flex items-center gap-2 text-lg font-bold"><ShieldAlert className="size-5 shrink-0" />{bookingCopy[language].otherAllergies}</h2>
        <span className="rounded-full bg-alert px-2.5 py-1 text-xs font-bold text-white">{copy.strictAvoidance}</span>
      </header>
      <ul className="divide-y divide-border px-5 pb-3">
        {allergies.map((allergy) => <li key={allergy.id} lang={allergy.language} dir="auto" className="py-4 text-xl font-bold">{allergy.text}</li>)}
      </ul>
    </section>
  )
}
