import { localizeProfileText } from "@/features/profile/localized-profile-text"
import { medicineCopy, medicineSpeech } from "@/features/profile/medicine-copy"
import { selectionEntries, type MedicineEntry, type MedicineSelection } from "@/features/profile/medicine-selection"
import type { LocalizedProfileText } from "@/features/profile/profile-data"
import type { SupportedLanguage } from "@/features/profile/translations"

export interface DescribedMedicine {
  key: string
  /** The name and the language it is actually written in (custom names may be untranslated). */
  name: { text: string; language: string }
  /** The class a specific drug belongs to. */
  classLabel?: string
  /** For whole classes: the member drugs it covers. */
  includes?: string
  /** What read-aloud says for the name. */
  spokenName: string
}

export function describeMedicineEntry(entry: MedicineEntry<LocalizedProfileText>, language: SupportedLanguage): DescribedMedicine {
  const copy = medicineCopy[language]
  const spoken = (id: string, fallback: string) => (language === "ar" ? medicineSpeech[id as keyof typeof medicineSpeech] : undefined) ?? fallback
  const separator = language === "ar" ? "، " : ", "
  switch (entry.kind) {
    case "class": {
      const name = copy.wholeClass(copy.classes[entry.id])
      return {
        key: entry.id,
        name: { text: name, language },
        includes: copy.includes(entry.memberIds.map((drug) => copy.drugs[drug]).join(separator)),
        spokenName: copy.wholeClass(spoken(entry.id, copy.classes[entry.id])),
      }
    }
    case "drug":
      return { key: entry.id, name: { text: copy.drugs[entry.id], language }, classLabel: copy.classes[entry.classId], spokenName: spoken(entry.id, copy.drugs[entry.id]) }
    case "custom": {
      const name = localizeProfileText(entry.name, language) ?? { text: "", language }
      return { key: entry.id, name, spokenName: name.text }
    }
  }
}

export function describeMedicines(selection: MedicineSelection<LocalizedProfileText> | undefined, language: SupportedLanguage) {
  return selection ? selectionEntries(selection).map((entry) => describeMedicineEntry(entry, language)) : []
}
