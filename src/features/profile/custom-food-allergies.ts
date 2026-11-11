import { localizeProfileText } from "@/features/profile/localized-profile-text"
import type { PublicProfile } from "@/features/profile/profile-data"
import type { SupportedLanguage } from "@/features/profile/translations"

export function getCustomFoodAllergies(profile: PublicProfile, language: SupportedLanguage) {
  return (profile.customFoodAllergies ?? []).flatMap((allergy) => {
    const name = localizeProfileText(allergy.name, language)
    return name ? [{ id: allergy.id, ...name }] : []
  })
}
