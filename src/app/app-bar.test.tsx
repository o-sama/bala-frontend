import { render, screen, within } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { AppBar } from "@/app/app-bar"
import { reviewCopy } from "@/features/reviews/review-copy"

const props = { profileId: "talia", onLanguageChange: vi.fn(), onThemeChange: vi.fn() }

describe("AppBar", () => {
  it("links the wordmark home to the active profile", () => {
    render(<AppBar {...props} route="reviews" language="en" theme="system" />)
    expect(screen.getByRole("link", { name: "Bala home" })).toHaveAttribute("href", "#/p/talia")
  })

  it("holds the main navigation, language and appearance controls in one bar", () => {
    render(<AppBar {...props} route="places" language="fr" theme="dark" />)
    const bar = screen.getByRole("banner")
    const navigation = within(bar).getByRole("navigation", { name: reviewCopy.fr.nav.label })
    expect(within(navigation).getByRole("link", { name: reviewCopy.fr.nav.places })).toHaveAttribute("aria-current", "page")
    expect(within(bar).getByRole("combobox", { name: "Language" })).toHaveTextContent("Français")
    expect(within(bar).getByRole("combobox", { name: /Apparence.*Sombre/ })).toBeInTheDocument()
  })
})
