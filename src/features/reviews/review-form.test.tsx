import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { ReviewError } from "./review-data"
import { ReviewForm } from "./review-form"

const place = { id: "google-id", name: "Jacobs & Co.", address: "Toronto", source: "google" as const }

describe("ReviewForm", () => {
  it("requires a selected place before saving", async () => {
    const save = vi.fn()
    render(<ReviewForm place={null} onSave={save} language="en" />)
    await userEvent.click(screen.getByRole("button", { name: "Save review" }))
    expect(await screen.findByRole("alert")).toHaveTextContent("Choose a place")
    expect(save).not.toHaveBeenCalled()
  })

  it("saves custom criteria, commits a pending tag and keeps allergy unassessed", async () => {
    const save = vi.fn().mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<ReviewForm place={place} onSave={save} language="en" />)
    await user.click(within(screen.getByRole("group", { name: /Overall rating/ })).getByRole("radio", { name: "4 stars" }))
    await user.type(screen.getByLabelText(/Written review/), "Staff listened carefully.")
    await user.type(screen.getByLabelText(/Custom tags/), "Date night{Enter}")
    await user.type(screen.getByLabelText(/Custom tags/), "date NIGHT{Enter}")
    await user.type(screen.getByLabelText(/Custom tags/), "Helpful staff")
    await user.click(screen.getByRole("button", { name: "Save review" }))
    expect(save).toHaveBeenCalledWith({ placeId: "google-id", overallRating: 4, allergyRating: null, text: "Staff listened carefully.", tags: ["Date night", "Helpful staff"], photos: [] })
  })

  it("hides unexpected error details behind a friendly message", async () => {
    const user = userEvent.setup()
    vi.spyOn(console, "error").mockImplementation(() => {})
    render(<ReviewForm place={place} onSave={vi.fn().mockRejectedValue(new Error("DOMException: internal"))} language="en" />)
    await user.click(within(screen.getByRole("group", { name: /Overall rating/ })).getByRole("radio", { name: "5 stars" }))
    await user.type(screen.getByLabelText(/Written review/), "Lovely.")
    await user.click(screen.getByRole("button", { name: "Save review" }))
    const alert = await screen.findByRole("alert")
    expect(alert).toHaveTextContent("Your review could not be saved")
    expect(alert).not.toHaveTextContent("internal")
  })

  it("keeps the form contents when saving fails", async () => {
    const user = userEvent.setup()
    vi.spyOn(console, "error").mockImplementation(() => {})
    render(<ReviewForm place={place} onSave={vi.fn().mockRejectedValue(new ReviewError("storageFailed"))} language="en" />)
    await user.click(within(screen.getByRole("group", { name: /Overall rating/ })).getByRole("radio", { name: "5 stars" }))
    await user.type(screen.getByLabelText(/Written review/), "A thoughtful team.")
    await user.click(screen.getByRole("button", { name: "Save review" }))
    expect(await screen.findByRole("alert")).toHaveTextContent("Storage may be full or unavailable")
    expect(screen.getByLabelText(/Written review/)).toHaveValue("A thoughtful team.")
  })
})
