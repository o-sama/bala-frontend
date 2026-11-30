import { ShieldAlert, TriangleAlert } from "lucide-react"

import { FoodIcon } from "@/features/profile/food-icon"
import type { Food } from "@/features/profile/profile-data"
import { translations, type SupportedLanguage } from "@/features/profile/translations"
import { cn } from "@/lib/utils"
import { AccentCard } from "@/components/ui/accent-card"

interface StaffAllergyBoardProps {
  foods: Food[]
  language: SupportedLanguage
}

export function StaffAllergyBoard({ foods, language }: StaffAllergyBoardProps) {
  const copy = translations[language]

  return (
    <AccentCard emphasis="strong" accent="primary" aria-labelledby="strict-allergies-heading">
      <header className="border-b border-border px-5 py-5">
        <h2 id="strict-allergies-heading" className="flex items-start gap-3 text-2xl font-bold leading-tight text-primary">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
            <ShieldAlert className="size-6" />
          </span>
          {copy.staffAllergiesHeading}
        </h2>
      </header>
      <div className="grid grid-cols-2 gap-px bg-border">
        {foods.map((food, index) => (
          <div
            key={food.id}
            className={cn(
              "flex min-h-32 flex-col items-center justify-center gap-2 bg-card px-3 py-4 text-center text-foreground",
              foods.length % 2 === 1 && index === foods.length - 1 && "col-span-2",
            )}
          >
            <FoodIcon foodId={food.id} />
            <span className="text-xl font-bold leading-tight">{copy.foods[food.id]}</span>
            <span className="text-xs font-semibold text-muted-foreground">
              {copy.families[food.familyId]}
            </span>
          </div>
        ))}
      </div>
      <p className="flex items-center justify-center gap-2 bg-alert px-5 py-4 text-center text-xl font-bold leading-tight text-white">
        <TriangleAlert aria-hidden="true" className="size-6 shrink-0" />
        {copy.staffAvoidanceInstruction}
      </p>
    </AccentCard>
  )
}
