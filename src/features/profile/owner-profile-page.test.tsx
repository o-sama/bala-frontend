import { useState } from "react"
import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { OwnerProfilePage } from "@/features/profile/owner-profile-page"
import type { CustomFoodAllergy, FoodId } from "@/features/profile/profile-data"

function SetupHarness() {
  const [selected, setSelected] = useState<FoodId[]>([])
  const [custom, setCustom] = useState<CustomFoodAllergy[]>([])
  return <OwnerProfilePage selectedFoodIds={selected} customFoodAllergies={custom} onSelectedFoodIdsChange={setSelected} onCustomFoodAllergiesChange={setCustom} onPreview={vi.fn()} />
}

describe("expanded owner selections", () => {
  it("searches all families and selects and deselects exact foods", () => {
    render(<SetupHarness />)
    fireEvent.change(screen.getByRole("searchbox", { name: "Search foods" }), { target: { value: "salmon" } })
    const salmon = screen.getByRole("checkbox", { name: "Salmon" })
    fireEvent.click(salmon)
    expect(salmon).toBeChecked()
    expect(screen.queryByRole("checkbox", { name: "Cod" })).not.toBeInTheDocument()
    fireEvent.click(salmon)
    expect(salmon).not.toBeChecked()
  })

  it("validates, adds, rejects duplicates, and removes custom foods", () => {
    render(<SetupHarness />)
    fireEvent.click(screen.getByRole("button", { name: "Add food" }))
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a food name")
    fireEvent.change(screen.getByRole("textbox", { name: "Custom food name" }), { target: { value: " Kiwi " } })
    fireEvent.click(screen.getByRole("button", { name: "Add food" }))
    expect(screen.getByRole("button", { name: "Remove Kiwi" })).toBeInTheDocument()
    fireEvent.change(screen.getByRole("textbox", { name: "Custom food name" }), { target: { value: "kiwi" } })
    fireEvent.click(screen.getByRole("button", { name: "Add food" }))
    expect(screen.getByRole("alert")).toHaveTextContent("already selected")
    fireEvent.click(screen.getByRole("button", { name: "Remove Kiwi" }))
    expect(screen.queryByRole("button", { name: "Remove Kiwi" })).not.toBeInTheDocument()
    fireEvent.change(screen.getByRole("searchbox", { name: "Search foods" }), { target: { value: "not in the catalogue" } })
    expect(screen.getByText(/No matching foods/)).toBeInTheDocument()
  })
})
