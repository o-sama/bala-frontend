import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { AppNavigation } from "@/app/app-navigation"
import { supportedLanguages } from "@/features/profile/translations"
import { PlacesPage } from "./places-page"
import { reviewCopy } from "./review-copy"
import { ReviewForm } from "./review-form"
import { reviewRepository } from "./review-repository"
import { ReviewsPage } from "./reviews-page"

function collectStringKeys(value: unknown, prefix = ""): string[] {
  if (typeof value === "string" || typeof value === "function") return [prefix]
  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
    collectStringKeys(child, prefix ? `${prefix}.${key}` : key),
  )
}

describe("review copy", () => {
  it("provides every English string in every supported language", () => {
    const englishKeys = collectStringKeys(reviewCopy.en).sort()
    for (const language of supportedLanguages) {
      expect(collectStringKeys(reviewCopy[language]).sort()).toEqual(englishKeys)
    }
  })

  it("interpolates counts, names and dates in every language", () => {
    for (const language of supportedLanguages) {
      const copy = reviewCopy[language]
      expect(copy.reviewedOn("DATE")).toContain("DATE")
      expect(copy.photoAlt(3)).toContain("3")
      expect(copy.removePhoto(2)).toContain("2")
      expect(copy.removeTag("Brunch")).toContain("Brunch")
      for (const rating of [1, 2, 3, 4, 5]) expect(copy.starLabel(rating)).not.toBe("")
      // Singular and plural must differ wherever the language inflects (Turkish does not).
      if (language !== "tr") expect(copy.starLabel(1)).not.toBe(copy.starLabel(5).replace("5", "1"))
    }
  })

  it("has no empty strings", () => {
    for (const language of supportedLanguages) {
      const json = JSON.stringify(reviewCopy[language])
      expect(json).not.toMatch(/:""/)
    }
  })
})

describe("localized navigation", () => {
  it("labels the main navigation in the viewer's language without forcing English", () => {
    render(<AppNavigation route="places" profileId="alex-demo" language="fr" />)
    const navigation = screen.getByRole("navigation", { name: reviewCopy.fr.nav.label })
    expect(navigation).not.toHaveAttribute("lang")
    expect(navigation).not.toHaveAttribute("dir")
    expect(screen.getByRole("link", { name: reviewCopy.fr.nav.places })).toHaveAttribute("aria-current", "page")
    expect(screen.getByRole("link", { name: reviewCopy.fr.nav.profile })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: reviewCopy.fr.nav.reviews })).toBeInTheDocument()
  })
})

describe("localized review pages", () => {
  beforeEach(() => {
    vi.spyOn(reviewRepository, "list").mockResolvedValue([])
  })

  it("renders My reviews right-to-left in Arabic", async () => {
    render(<ReviewsPage profileId="alex-demo" language="ar" onLanguageChange={vi.fn()} />)
    const heading = await screen.findByRole("heading", { level: 1, name: reviewCopy.ar.reviewsHeading })
    expect(heading.closest("main")).toHaveAttribute("dir", "rtl")
    expect(await screen.findByRole("heading", { name: reviewCopy.ar.emptyHeading })).toBeInTheDocument()
  })

  it("offers the language selector instead of an English tagline", () => {
    render(<PlacesPage profileId="alex-demo" language="es" onLanguageChange={vi.fn()} onSaved={vi.fn()} />)
    expect(screen.getByRole("heading", { level: 1, name: reviewCopy.es.placesHeading })).toBeInTheDocument()
    expect(screen.getByRole("combobox")).toHaveTextContent("Español")
    expect(screen.queryByText("Find a place. Share your experience.")).not.toBeInTheDocument()
  })

  it("shows a load failure in the viewer's language, not the raw storage error", async () => {
    vi.spyOn(reviewRepository, "list").mockRejectedValue(new Error("QuotaExceededError: internal detail"))
    vi.spyOn(console, "error").mockImplementation(() => {})
    render(<ReviewsPage profileId="alex-demo" language="tr" onLanguageChange={vi.fn()} />)
    const alert = await screen.findByRole("alert")
    expect(alert).toHaveTextContent(reviewCopy.tr.errors.loadFailed)
    expect(alert).not.toHaveTextContent("internal detail")
  })
})

describe("localized review form", () => {
  it("validates in the viewer's language", async () => {
    render(<ReviewForm place={null} onSave={vi.fn()} language="es" />)
    await userEvent.click(screen.getByRole("button", { name: reviewCopy.es.saveReview }))
    expect(await screen.findByRole("alert")).toHaveTextContent(reviewCopy.es.errors.missingPlace)
  })

  it("labels star ratings in the viewer's language", () => {
    render(<ReviewForm place={null} onSave={vi.fn()} language="fr" />)
    expect(screen.getAllByRole("radio", { name: reviewCopy.fr.starLabel(4) }).length).toBeGreaterThan(0)
  })
})
