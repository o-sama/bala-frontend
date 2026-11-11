import { describe, expect, it } from "vitest"

import { getBookingSummary, getPublicProfileUrl } from "@/features/profile/booking-summary"
import { demoProfile, taliaProfile } from "@/features/profile/profile-data"

const profileUrl = "https://o-sama.github.io/bala-frontend/#/p/alex-demo"

describe("booking summaries", () => {
  it("includes configured dining requirements and a canonical profile link", () => {
    const text = getBookingSummary(demoProfile, "en", profileUrl)
    expect(text).toContain("Walnuts")
    expect(text).toContain("Celiac")
    expect(text).toContain("Avoid wheat, barley, rye")
    expect(text).toContain("Lactose")
    expect(text).toContain("cross-contact")
    expect(text).toContain(profileUrl)
    expect(text).not.toContain("Penicillin")
    expect(text).not.toContain("Jamie")
    expect(text).not.toContain("416")
  })

  it("includes only a profile's exact selections and configured sections", () => {
    const text = getBookingSummary(taliaProfile, "en", "https://example.com/#/p/talia")
    expect(text).toContain("Almonds")
    expect(text).not.toContain("Pistachios")
    expect(text).not.toContain("Celiac")
    expect(text).not.toContain("Sensitivities")
  })

  it("localizes the summary into Arabic while retaining the link", () => {
    const text = getBookingSummary(demoProfile, "ar", profileUrl)
    expect(text).toContain("الجوز")
    expect(text).not.toContain("Walnuts")
    expect(text).toContain(profileUrl)
  })

  it("keeps the Pages base path, resolves the actual profile, and drops unrelated URL state", () => {
    expect(getPublicProfileUrl("talia", "https://o-sama.github.io/bala-frontend/?v=old#/p/missing-profile-review/staff/medicine"))
      .toBe("https://o-sama.github.io/bala-frontend/#/p/talia")
  })
})
