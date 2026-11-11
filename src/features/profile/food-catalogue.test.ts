import { describe, expect, it } from "vitest"

import { foods, groupSelectedFoods } from "@/features/profile/profile-data"
import { translations } from "@/features/profile/translations"

describe("expanded food catalogue", () => {
  it("preserves exact species and separates food families", () => {
    expect(groupSelectedFoods(["salmon", "shrimp", "clam", "cow-milk", "chicken-egg", "sesame", "wheat", "mustard"]))
      .toEqual(expect.arrayContaining([
        { familyId: "fish", foods: [{ id: "salmon", familyId: "fish" }] },
        { familyId: "crustaceans", foods: [{ id: "shrimp", familyId: "crustaceans" }] },
        { familyId: "molluscs", foods: [{ id: "clam", familyId: "molluscs" }] },
      ]))
    expect(groupSelectedFoods(["salmon"]).flatMap((group) => group.foods.map((food) => food.id))).toEqual(["salmon"])
  })

  it("has a unique id and a translation for every food and family in each supported language", () => {
    expect(new Set(foods.map((food) => food.id)).size).toBe(foods.length)
    for (const copy of Object.values(translations)) {
      for (const food of foods) {
        expect(copy.foods[food.id]).toBeTruthy()
        expect(copy.families[food.familyId]).toBeTruthy()
      }
    }
  })
})
