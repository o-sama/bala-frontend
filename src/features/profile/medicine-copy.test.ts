import { describe, expect, it } from "vitest"

import { supportedLanguages } from "./translations"
import { medicineClasses } from "./medicine-catalogue"
import { medicineCopy } from "./medicine-copy"

describe("medicine copy", () => {
  it("names every class and drug in every language", () => {
    for (const language of supportedLanguages) {
      const copy = medicineCopy[language]
      for (const entry of medicineClasses) {
        expect(copy.classes[entry.id], `${language} ${entry.id}`).toBeTruthy()
        for (const drug of entry.memberIds) expect(copy.drugs[drug], `${language} ${drug}`).toBeTruthy()
      }
      expect(Object.keys(copy.editor).sort()).toEqual(Object.keys(medicineCopy.en.editor).sort())
    }
  })

  it("phrases a whole class and its members", () => {
    expect(medicineCopy.en.wholeClass("Penicillins")).toBe("Penicillins — whole class")
    expect(medicineCopy.en.includes("amoxicillin, ampicillin")).toBe("Includes amoxicillin, ampicillin")
  })
})
