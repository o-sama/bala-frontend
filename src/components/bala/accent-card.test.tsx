import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { AccentCard } from "@/components/bala/accent-card"

describe("AccentCard", () => {
  it("renders a section with a coloured start stripe by default", () => {
    render(<AccentCard aria-label="card" accent="alert">content</AccentCard>)
    const card = screen.getByRole("region", { name: "card" })
    expect(card.tagName).toBe("SECTION")
    expect(card).toHaveClass("border-s-[3px]", "border-border", "border-s-alert")
  })

  it("keeps the stripe colour when the strong variant tints the whole border", () => {
    // tailwind-merge drops a border-s colour that precedes a general border colour, so order matters.
    render(<AccentCard as="div" data-testid="card" accent="medicine" emphasis="strong" className="text-medicine-ink">content</AccentCard>)
    const card = screen.getByTestId("card")
    expect(card.tagName).toBe("DIV")
    expect(card).toHaveClass("border-2", "border-s-4", "border-medicine-border/60", "border-s-medicine-border", "text-medicine-ink")
  })
})
