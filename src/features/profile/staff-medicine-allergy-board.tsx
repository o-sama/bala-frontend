import { Pill } from "lucide-react"

import { MedicineEntryItems } from "@/features/profile/medicine-entry-items"
import type { PublicProfile } from "@/features/profile/profile-data"
import { translations, type SupportedLanguage } from "@/features/profile/translations"
import { AccentCard } from "@/components/bala/accent-card"
import { IconTile } from "@/components/bala/icon-tile"

interface StaffMedicineAllergyBoardProps {
  medicineAllergies: PublicProfile["medicineAllergies"]
  language: SupportedLanguage
}

export function StaffMedicineAllergyBoard({ medicineAllergies, language }: StaffMedicineAllergyBoardProps) {
  const copy = translations[language]

  return (
    <AccentCard
      emphasis="strong"
      accent="medicine"
      className="text-medicine-ink"
      aria-labelledby="staff-medicine-allergies-heading"
    >
      <header className="border-b border-border px-5 py-4">
        <h2 id="staff-medicine-allergies-heading" className="flex items-start gap-3 text-xl font-bold leading-tight">
          <IconTile tone="medicine" size="md">
            <Pill />
          </IconTile>
          {copy.medicineAllergiesStaffHeading}
        </h2>
      </header>
      <div className="space-y-2 px-5 py-4">
        <MedicineEntryItems selection={medicineAllergies} language={language} size="large" />
        <p className="pt-1 text-sm font-semibold leading-5">{copy.medicineEmergencyInstruction}</p>
      </div>
    </AccentCard>
  )
}
