import { ShieldAlert } from "lucide-react"

import { cn } from "@/lib/utils"
import { describeMedicines } from "@/features/profile/medicine-entries"
import { MedicineProfileDetails } from "@/features/profile/medicine-profile-details"
import { OriginalLanguageMarker } from "@/features/profile/original-language-marker"
import type { PublicProfile } from "@/features/profile/profile-data"
import type { SupportedLanguage } from "@/features/profile/translations"

interface MedicineEntryItemsProps {
  selection: PublicProfile["medicineAllergies"]
  language: SupportedLanguage
  /** Staff view uses larger names. */
  size?: "default" | "large"
}

/** One panel per selected class, drug or custom medicine, with its recorded reaction and notes. */
export function MedicineEntryItems({ selection, language, size = "default" }: MedicineEntryItemsProps) {
  return describeMedicines(selection, language).map((medicine) => (
    <div key={medicine.key} className="rounded-xl bg-medicine-panel px-4 py-3 text-medicine-ink">
      {medicine.classLabel && <p className="ms-9 text-xs font-semibold opacity-80">{medicine.classLabel}</p>}
      <div className="flex items-center gap-3">
        <ShieldAlert aria-hidden="true" className="size-6 shrink-0" />
        <span className="min-w-0">
          <span lang={medicine.name.language} dir="auto" className={cn("font-bold break-words", size === "large" ? "text-xl" : "text-lg")}>{medicine.name.text}</span>
          <OriginalLanguageMarker sourceLanguage={medicine.name.language} viewerLanguage={language} className="ms-2" />
        </span>
      </div>
      {medicine.includes && <p className="ms-9 mt-1 text-sm opacity-80">{medicine.includes}</p>}
      <MedicineProfileDetails details={selection?.details[medicine.key]} language={language} />
    </div>
  ))
}
