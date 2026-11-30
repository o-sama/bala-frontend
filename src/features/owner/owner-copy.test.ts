import { describe, expect, it } from "vitest"

import { supportedLanguages } from "@/features/profile/translations"
import { ownerCopy } from "./owner-copy"

function keysOf(value: unknown, prefix = ""): string[] {
  if (typeof value === "string" || typeof value === "function") return [prefix]
  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) => keysOf(child, prefix ? `${prefix}.${key}` : key))
}

describe("owner copy", () => {
  it("has every English string in every language, with no empty strings", () => {
    const english = keysOf(ownerCopy.en).sort()
    for (const language of supportedLanguages) {
      expect(keysOf(ownerCopy[language]).sort()).toEqual(english)
      expect(JSON.stringify(ownerCopy[language])).not.toMatch(/:""/)
    }
  })

  it("uses the agreed first-run question", () => {
    expect(ownerCopy.en.whoWillWear).toBe("Who will wear this band?")
    expect(ownerCopy.en.relationship.self).toBe("Me")
    expect(ownerCopy.en.relationship.caredFor).toBe("Someone I look after")
    expect(ownerCopy.en.relationship.caredForHint).toBe("a child, family member, or someone I care for")
  })
})
