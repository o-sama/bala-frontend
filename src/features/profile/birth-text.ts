import type { PublicProfile } from "@/features/profile/profile-data"
import { translations, type SupportedLanguage } from "@/features/profile/translations"

/** The band's birth line for an opted-in profile, or undefined when the owner keeps it private. */
export function formatBirth(birth: PublicProfile["birth"], language: SupportedLanguage): string | undefined {
  if (!birth) return undefined
  const copy = translations[language]
  if (birth.display === "age") return copy.birthAge(birth.age)
  const [year, month, day] = birth.date.split("-").map(Number)
  return copy.birthDate(new Intl.DateTimeFormat(copy.locale, { dateStyle: "long" }).format(new Date(year, month - 1, day)))
}
