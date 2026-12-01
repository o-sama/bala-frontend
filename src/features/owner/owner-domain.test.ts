import { describe, expect, it } from "vitest"

import { can } from "./permissions"
import { defaultVisibility, emptyProfileContent, isChecklistComplete } from "./person-defaults"
import { summarize } from "./profile-summaries"
import { ageOn, toPublicProfile } from "./public-projection"
import { checklistSections, type Person } from "./owner-types"

function person(overrides: Partial<Person> = {}): Person {
  return {
    id: "sam",
    fullName: "Sam Morgan",
    firstName: "Sam",
    relationship: "cared-for",
    myRole: "admin",
    isSelf: false,
    profile: {
      ...emptyProfileContent(),
      selectedFoodIds: ["peanut"],
      emergencyInfo: { carriesEpinephrine: true, epinephrineLocation: { original: "en", values: { en: "Backpack" } }, contactName: "Alex", contactPhone: "+1 416-555-0142" },
    },
    visibility: defaultVisibility("cared-for"),
    completedSections: [],
    updatedAt: "2026-11-30T10:00:00.000Z",
    version: 1,
    ...overrides,
  }
}

describe("ageOn", () => {
  it("increments on the birthday, not before", () => {
    expect(ageOn("2018-06-15", new Date(2026, 5, 14))).toBe(7)
    expect(ageOn("2018-06-15", new Date(2026, 5, 15))).toBe(8)
    expect(ageOn("2018-06-15", new Date(2026, 5, 16))).toBe(8)
  })

  it("treats a 29 February birthday as passed on 1 March in non-leap years", () => {
    expect(ageOn("2016-02-29", new Date(2026, 1, 28))).toBe(9)
    expect(ageOn("2016-02-29", new Date(2026, 2, 1))).toBe(10)
    expect(ageOn("2016-02-29", new Date(2028, 1, 29))).toBe(12)
  })
})

describe("toPublicProfile", () => {
  const today = new Date(2026, 10, 30)

  it("exposes only the age when age display is chosen", () => {
    const result = toPublicProfile(person({ dateOfBirth: "2018-06-15", visibility: { ...defaultVisibility("cared-for"), birthDisplay: "age" } }), today)
    expect(result.birth).toEqual({ display: "age", age: 8 })
    expect(JSON.stringify(result)).not.toContain("2018-06-15")
  })

  it("exposes the date only when date display is chosen, and nothing when hidden or missing", () => {
    expect(toPublicProfile(person({ dateOfBirth: "2018-06-15", visibility: { ...defaultVisibility("cared-for"), birthDisplay: "date" } }), today).birth)
      .toEqual({ display: "date", date: "2018-06-15" })
    expect(toPublicProfile(person({ dateOfBirth: "2018-06-15" }), today).birth).toBeUndefined()
    expect(toPublicProfile(person({ visibility: { ...defaultVisibility("cared-for"), birthDisplay: "age" } }), today).birth).toBeUndefined()
  })

  it("shows the first name only when chosen", () => {
    expect(toPublicProfile(person(), today).fullName).toBe("Sam")
    expect(toPublicProfile(person({ visibility: { ...defaultVisibility("cared-for"), nameDisplay: "full" } }), today).fullName).toBe("Sam Morgan")
  })

  it("omits hidden emergency details and drops the section when nothing remains", () => {
    const hiddenPhone = toPublicProfile(person({ visibility: { ...defaultVisibility("cared-for"), showContactPhone: false } }), today)
    expect(hiddenPhone.emergencyInfo?.contactPhone).toBeUndefined()
    expect(hiddenPhone.emergencyInfo?.contactName).toBe("Alex")

    const nothing = toPublicProfile(person({
      profile: { ...emptyProfileContent(), emergencyInfo: { carriesEpinephrine: false, contactName: "Alex" } },
      visibility: { ...defaultVisibility("cared-for"), showEpinephrineLocation: false, showContactName: false, showContactPhone: false, showCarePlan: false },
    }), today)
    expect(nothing.emergencyInfo).toBeUndefined()
  })

  it("maps owner free text to the public translations shape", () => {
    const result = toPublicProfile(person(), today)
    expect(result.emergencyInfo?.epinephrineLocation).toBe("Backpack")
    expect(result.emergencyInfo?.epinephrineLocationTranslations).toEqual({ en: "Backpack" })
  })
})

describe("medicine allergies", () => {
  const today = new Date(2026, 10, 30)
  const medicines = {
    classIds: ["penicillins" as const],
    drugIds: ["amoxicillin" as const, "ibuprofen" as const],
    custom: [{ id: "c1", name: { original: "fr" as const, values: { fr: "Métamizole", en: " " } } }],
    details: { penicillins: { reaction: { original: "en" as const, values: { en: "Hives" } } }, amoxicillin: { notes: { original: "en" as const, values: { en: "Covered by class" } } } },
  }

  it("projects the normalized selection with public text", () => {
    const result = toPublicProfile(person({ profile: { ...emptyProfileContent(), medicineAllergies: medicines } }), today)
    expect(result.medicineAllergies).toEqual({
      classIds: ["penicillins"],
      drugIds: ["ibuprofen"],
      custom: [{ id: "c1", name: { fr: "Métamizole" } }],
      details: { penicillins: { reaction: { en: "Hives" }, notes: undefined } },
    })
  })

  it("summarizes classes, drugs and custom medicines on the profile card", () => {
    const saved = person({ profile: { ...emptyProfileContent(), medicineAllergies: medicines }, completedSections: ["medicines"] })
    expect(summarize(saved, "medicines", "en", today)).toBe("Penicillins — whole class, Ibuprofen, Métamizole")
    expect(summarize(person({ completedSections: ["medicines"] }), "medicines", "en", today)).toBe("None")
  })
})

describe("permissions", () => {
  it("follows the role table", () => {
    expect(can("viewer", "view")).toBe(true)
    expect(can("viewer", "editContent")).toBe(false)
    expect(can("editor", "editVisibility")).toBe(true)
    expect(can("editor", "manageBands")).toBe(false)
    expect(can("admin", "deletePerson")).toBe(true)
  })
})

describe("person defaults", () => {
  it("hides personal details for 'Me' and shows the contact for someone looked after", () => {
    expect(defaultVisibility("self")).toEqual({
      nameDisplay: "full", birthDisplay: "hidden",
      showEpinephrineLocation: false, showContactName: false, showContactPhone: false, showCarePlan: false,
    })
    expect(defaultVisibility("cared-for")).toEqual({
      nameDisplay: "first", birthDisplay: "hidden",
      showEpinephrineLocation: true, showContactName: true, showContactPhone: true, showCarePlan: false,
    })
  })

  it("completes the checklist only when all five sections are saved", () => {
    expect(isChecklistComplete(person({ completedSections: checklistSections.slice(0, 4) }))).toBe(false)
    expect(isChecklistComplete(person({ completedSections: [...checklistSections, "details"] }))).toBe(true)
  })
})
