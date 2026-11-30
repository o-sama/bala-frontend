import { useState } from "react"

import type { CustomFoodAllergy, FoodId, PublicProfile } from "@/features/profile/profile-data"

/**
 * In-memory owner-setup edits layered over a bundled profile, keyed by profile ID.
 * Prototype only: nothing is persisted, so edits are lost on reload.
 */
export function useOwnerDraft(baseProfile: PublicProfile) {
  const [foodSelections, setFoodSelections] = useState<Record<string, FoodId[]>>({})
  const [customSelections, setCustomSelections] = useState<Record<string, CustomFoodAllergy[]>>({})

  const profile: PublicProfile = {
    ...baseProfile,
    selectedFoodIds: foodSelections[baseProfile.id] ?? baseProfile.selectedFoodIds,
    customFoodAllergies: customSelections[baseProfile.id] ?? baseProfile.customFoodAllergies ?? [],
  }

  const setSelectedFoodIds = (foodIds: FoodId[]) =>
    setFoodSelections((current) => ({ ...current, [baseProfile.id]: foodIds }))
  const setCustomFoodAllergies = (allergies: CustomFoodAllergy[]) =>
    setCustomSelections((current) => ({ ...current, [baseProfile.id]: allergies }))

  return { profile, setSelectedFoodIds, setCustomFoodAllergies }
}
