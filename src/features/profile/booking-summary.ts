import { buildRouteHash } from "@/app/use-hash-route"
import { getCustomFoodAllergies } from "@/features/profile/custom-food-allergies"
import { bookingCopy } from "@/features/profile/booking-copy"
import { groupSelectedFoods, type PublicProfile } from "@/features/profile/profile-data"
import { translations, type SupportedLanguage } from "@/features/profile/translations"

export function getPublicProfileUrl(profileId: string, currentUrl: string) {
  const url = new URL(currentUrl)
  url.search = ""
  url.hash = buildRouteHash("profile", profileId)
  return url.href
}

export function getBookingSummary(profile: PublicProfile, language: SupportedLanguage, profileUrl: string) {
  const copy = translations[language]
  const booking = bookingCopy[language]
  const separator = language === "ar" ? "، " : ", "
  const selectedFoods = groupSelectedFoods(profile.selectedFoodIds).flatMap((group) =>
    group.foods.map((food) => copy.foods[food.id]),
  ).concat(getCustomFoodAllergies(profile, language).map((allergy) => allergy.text))
  const hasCeliac = profile.dietaryConditionIds.includes("celiac")
  const hasStrictNeeds = selectedFoods.length > 0 || hasCeliac
  const sensitivities = profile.sensitivityIds.map((id) => copy.sensitivities[id])

  return [
    `${booking.heading}: ${profile.fullName}`,
    selectedFoods.length > 0 ? `${copy.foodAllergies} (${copy.strictAvoidance}): ${selectedFoods.join(separator)}.` : "",
    hasCeliac ? `${copy.celiacStaffHeading}. ${copy.celiacAvoidanceInstruction}` : "",
    sensitivities.length > 0 ? `${copy.sensitivitiesHeading} — ${copy.avoidIfPossible}: ${sensitivities.join(separator)}.` : "",
    hasStrictNeeds ? copy.avoidCrossContact : "",
    hasStrictNeeds || sensitivities.length > 0 ? copy.cannotAccommodate : "",
    copy.unlistedNotice,
    `${booking.profileLink}: ${profileUrl}`,
  ].filter(Boolean).join("\n")
}
