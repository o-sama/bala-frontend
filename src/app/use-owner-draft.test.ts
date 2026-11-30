import { act, renderHook } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { useOwnerDraft } from "@/app/use-owner-draft"
import { demoProfile, taliaProfile, type PublicProfile } from "@/features/profile/profile-data"

describe("useOwnerDraft", () => {
  it("starts from the bundled profile", () => {
    const { result } = renderHook(() => useOwnerDraft(demoProfile))
    expect(result.current.profile.selectedFoodIds).toEqual(demoProfile.selectedFoodIds)
    expect(result.current.profile.customFoodAllergies).toEqual(demoProfile.customFoodAllergies ?? [])
  })

  it("keeps edits scoped to the profile they were made on", () => {
    const { result, rerender } = renderHook(({ profile }: { profile: PublicProfile }) => useOwnerDraft(profile), {
      initialProps: { profile: demoProfile },
    })

    act(() => result.current.setSelectedFoodIds(["peanut"]))
    expect(result.current.profile.selectedFoodIds).toEqual(["peanut"])

    rerender({ profile: taliaProfile })
    expect(result.current.profile.selectedFoodIds).toEqual(taliaProfile.selectedFoodIds)

    rerender({ profile: demoProfile })
    expect(result.current.profile.selectedFoodIds).toEqual(["peanut"])
  })

  it("does not mutate the bundled profile", () => {
    const original = [...demoProfile.selectedFoodIds]
    const { result } = renderHook(() => useOwnerDraft(demoProfile))
    act(() => result.current.setCustomFoodAllergies([]))
    act(() => result.current.setSelectedFoodIds([]))
    expect(demoProfile.selectedFoodIds).toEqual(original)
  })
})
