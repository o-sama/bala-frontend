import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { Badge } from "@/components/bala/badge"
import { IconTile } from "@/components/bala/icon-tile"
import { Notice } from "@/components/bala/notice"

describe("IconTile", () => {
  it("is decorative and carries its category tone", () => {
    render(<IconTile tone="medicine" data-testid="tile"><svg /></IconTile>)
    const tile = screen.getByTestId("tile")
    expect(tile).toHaveAttribute("aria-hidden", "true")
    expect(tile).toHaveClass("bg-medicine-panel", "text-medicine-ink", "size-9")
  })

  it("supports larger sizes", () => {
    render(<IconTile size="lg" data-testid="tile"><svg /></IconTile>)
    expect(screen.getByTestId("tile")).toHaveClass("size-14", "rounded-2xl")
  })
})

describe("Badge", () => {
  it("renders a strong alert pill", () => {
    render(<Badge tone="alert">Strictly gluten-free</Badge>)
    expect(screen.getByText("Strictly gluten-free")).toHaveClass("bg-alert-strong", "text-white", "rounded-full")
  })
})

describe("Notice", () => {
  it("announces errors as alerts by default for the danger tone", () => {
    render(<Notice tone="danger">Reviews could not be loaded.</Notice>)
    expect(screen.getByRole("alert")).toHaveTextContent("Reviews could not be loaded.")
  })

  it("uses a status role for neutral messages and honours an explicit role", () => {
    const { unmount } = render(<Notice>Loading…</Notice>)
    expect(screen.getByRole("status")).toHaveTextContent("Loading…")
    unmount()
    render(<Notice tone="danger" role="note">Foods not listed have not been marked safe.</Notice>)
    expect(screen.getByRole("note")).toBeInTheDocument()
  })
})
