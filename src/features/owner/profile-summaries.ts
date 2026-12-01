import { medicineCopy } from "@/features/profile/medicine-copy"
import { selectionEntries } from "@/features/profile/medicine-selection"
import { translations, type SupportedLanguage } from "@/features/profile/translations"
import { ownerCopy } from "./owner-copy"
import type { Person, SectionId } from "./owner-types"
import { ageOn } from "./public-projection"

/** One-line summary per profile card: saved content, "None", or "Not set up". */
export function summarize(person: Person, section: SectionId, language: SupportedLanguage, today = new Date()): string {
  const copy = ownerCopy[language]
  const catalogue = translations[language]
  const { profile } = person
  const saved = person.completedSections.includes(section)
  const list = (items: string[]) => (items.length ? items.join(", ") : saved ? copy.noneSaved : copy.notSetUp)

  switch (section) {
    case "details":
      return [person.fullName, person.dateOfBirth ? copy.ageSummary(ageOn(person.dateOfBirth, today)) : null].filter(Boolean).join(" · ")
    case "foods": {
      const count = profile.selectedFoodIds.length + profile.customFoodAllergies.length
      return count ? copy.foodsCount(count) : saved ? copy.noneSaved : copy.notSetUp
    }
    case "strict-needs":
      return list(profile.dietaryConditionIds.map((id) => catalogue.dietaryConditions[id]))
    case "sensitivities":
      return list(profile.sensitivityIds.map((id) => catalogue.sensitivities[id]))
    case "medicines":
      return list(selectionEntries(profile.medicineAllergies).map((entry) => {
        const names = medicineCopy[language]
        if (entry.kind === "class") return names.wholeClass(names.classes[entry.id])
        if (entry.kind === "drug") return names.drugs[entry.id]
        return entry.name.values[entry.name.original] ?? ""
      }))
    case "emergency": {
      const info = profile.emergencyInfo
      const filled = [info.carriesEpinephrine, info.contactName, info.contactPhone, info.actionPlanUrl].filter(Boolean).length
      return filled || saved ? copy.emergencyCount(filled, 4) : copy.notSetUp
    }
    case "visibility":
      return person.visibility.nameDisplay === "full" ? copy.fullName : copy.firstNameOnly
  }
}
