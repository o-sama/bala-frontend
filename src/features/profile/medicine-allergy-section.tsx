import { Pill } from "lucide-react"

import { CardContent, CardHeader } from "@/components/ui/card"
import { MedicineEntryItems } from "@/features/profile/medicine-entry-items"
import type { PublicProfile } from "@/features/profile/profile-data"
import { translations, type SupportedLanguage } from "@/features/profile/translations"
import { AccentCard } from "@/components/bala/accent-card"
import { IconTile } from "@/components/bala/icon-tile"

interface MedicineAllergySectionProps {
  medicineAllergies: PublicProfile["medicineAllergies"]
  language: SupportedLanguage
}

export function MedicineAllergySection({ medicineAllergies, language }: MedicineAllergySectionProps) {
  const copy = translations[language]

  return (
    <AccentCard as="div" accent="medicine" className="text-foreground">
      <CardHeader className="gap-2 px-5 pt-5">
        <h2 className="flex items-center gap-2 text-lg font-bold text-medicine-ink">
          <IconTile tone="medicine">
            <Pill />
          </IconTile>
          {copy.medicineAllergiesHeading}
        </h2>
        <p className="text-xs leading-5 text-muted-foreground">{copy.medicineAllergyExplanation}</p>
      </CardHeader>
      <CardContent className="space-y-3 px-5 pb-5">
        <MedicineEntryItems selection={medicineAllergies} language={language} />
        <p className="text-xs font-semibold leading-5">{copy.medicineEmergencyInstruction}</p>
      </CardContent>
    </AccentCard>
  )
}
