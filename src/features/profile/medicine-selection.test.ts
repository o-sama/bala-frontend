import { describe, expect, it } from "vitest"

import { classOf, medicineClasses } from "./medicine-catalogue"
import { emptyMedicineSelection, isEmptySelection, normalizeSelection, selectionEntries } from "./medicine-selection"

const specClassIds = [
  "penicillins", "cephalosporins", "sulfonamides", "macrolides", "tetracyclines", "fluoroquinolones",
  "nsaids", "opioids", "local-anaesthetics", "neuromuscular-blockers", "anticonvulsants", "contrast-media",
]

describe("medicine catalogue", () => {
  it("has the twelve classes in order, each unverified with at least one member", () => {
    expect(medicineClasses.map((entry) => entry.id)).toEqual(specClassIds)
    for (const entry of medicineClasses) {
      expect(entry.memberIds.length).toBeGreaterThan(0)
      expect(entry.verified).toBe(false)
    }
  })

  it("places every drug in exactly one class", () => {
    const members = medicineClasses.flatMap((entry) => entry.memberIds)
    expect(new Set(members).size).toBe(members.length)
    expect(classOf("amoxicillin")).toBe("penicillins")
    expect(classOf("ibuprofen")).toBe("nsaids")
  })
})

describe("medicine selection", () => {
  it("lets a whole class cover its drugs and keeps details only for selected entries", () => {
    const normalized = normalizeSelection({
      classIds: ["penicillins", "penicillins"],
      drugIds: ["amoxicillin", "ibuprofen"],
      custom: [{ id: "c1", name: "Metamizole" }],
      details: { amoxicillin: { reaction: "a" }, penicillins: { reaction: "b" }, c1: { notes: "c" }, gone: { reaction: "d" } },
    })
    expect(normalized.classIds).toEqual(["penicillins"])
    expect(normalized.drugIds).toEqual(["ibuprofen"])
    expect(Object.keys(normalized.details).sort()).toEqual(["c1", "penicillins"])
  })

  it("lists classes, then drugs, then custom medicines in catalogue order", () => {
    const entries = selectionEntries({
      classIds: ["opioids", "penicillins"],
      drugIds: ["ibuprofen", "azithromycin"],
      custom: [{ id: "c1", name: "Metamizole" }],
      details: {},
    })
    expect(entries.map((entry) => entry.kind === "custom" ? entry.name : entry.id)).toEqual(["penicillins", "opioids", "azithromycin", "ibuprofen", "Metamizole"])
    expect(entries[0]).toMatchObject({ kind: "class", memberIds: expect.arrayContaining(["amoxicillin"]) })
    expect(entries[2]).toMatchObject({ kind: "drug", classId: "macrolides" })
  })

  it("drops ids the catalogue does not know instead of failing", () => {
    const selection = { classIds: ["retired-class", "opioids"], drugIds: ["retired-drug", "ibuprofen"], custom: [], details: { "retired-drug": { reaction: "x" } } } as never
    expect(normalizeSelection(selection)).toEqual({ classIds: ["opioids"], drugIds: ["ibuprofen"], custom: [], details: {} })
    expect(selectionEntries(selection).map((entry: { id: string }) => entry.id)).toEqual(["opioids", "ibuprofen"])
  })

  it("knows when nothing is selected", () => {
    expect(isEmptySelection(emptyMedicineSelection())).toBe(true)
    expect(isEmptySelection({ ...emptyMedicineSelection<string>(), custom: [{ id: "c1", name: "X" }] })).toBe(false)
  })
})
