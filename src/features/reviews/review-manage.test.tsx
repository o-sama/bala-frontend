import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import { PlacePicker } from "./place-picker"
import { validateReview, type PlaceReview } from "./review-data"
import { ReviewForm } from "./review-form"
import { reviewRepository } from "./review-repository"
import { ReviewsPage } from "./reviews-page"

const manualReview: PlaceReview = {
  id: "review-1",
  profileId: "alex-demo",
  createdAt: "2026-11-20T12:00:00.000Z",
  placeId: "",
  manualPlace: { name: "Corner Bakery", address: "Queen St W" },
  overallRating: 3,
  allergyRating: 4,
  text: "They kept a separate tray for my order.",
  tags: ["Careful staff"],
  photos: [],
}

afterEach(() => vi.restoreAllMocks())

describe("manual places", () => {
  it("accepts a user-entered place instead of a Google place", () => {
    const draft = { placeId: "", overallRating: 4, allergyRating: null, text: "Good.", tags: [], photos: [] }
    expect(validateReview({ ...draft, manualPlace: { name: "Corner Bakery", address: "" } })).toBeNull()
    expect(validateReview({ ...draft, manualPlace: { name: "  ", address: "" } })).toBe("missingPlace")
    expect(validateReview({ ...draft, manualPlace: { name: "x".repeat(101), address: "" } })).toBe("invalidPlace")
    expect(validateReview({ ...draft, manualPlace: { name: "Bakery", address: "x".repeat(201) } })).toBe("invalidPlace")
  })

  it("lets visitors add the place themselves when Google Maps is not connected", async () => {
    const onSelect = vi.fn()
    render(<PlacePicker onSelect={onSelect} language="en" />)
    await userEvent.type(screen.getByLabelText("Place name"), " Corner Bakery ")
    await userEvent.type(screen.getByLabelText(/Address or area/), "Queen St W")
    await userEvent.click(screen.getByRole("button", { name: "Use this place" }))
    expect(onSelect).toHaveBeenLastCalledWith({ id: "", name: "Corner Bakery", address: "Queen St W", source: "manual" })
  })
})

describe("editing a review", () => {
  it("prefills the form and saves the changes", async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue(undefined)
    const onCancel = vi.fn()
    render(
      <ReviewForm
        language="en"
        initial={manualReview}
        place={{ id: "", name: "Corner Bakery", address: "Queen St W", source: "manual" }}
        onSave={onSave}
        onCancel={onCancel}
      />,
    )

    expect(screen.getByRole("heading", { name: "Edit your review" })).toBeInTheDocument()
    expect(screen.getByLabelText(/Written review/)).toHaveValue(manualReview.text)
    expect(screen.getByText("Careful staff")).toBeInTheDocument()

    await user.clear(screen.getByLabelText(/Written review/))
    await user.type(screen.getByLabelText(/Written review/), "Still careful on a second visit.")
    await user.click(screen.getByRole("button", { name: "Save changes" }))
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
      text: "Still careful on a second visit.",
      manualPlace: { name: "Corner Bakery", address: "Queen St W" },
      overallRating: 3,
      allergyRating: 4,
    }))

    await user.click(screen.getByRole("button", { name: "Cancel" }))
    expect(onCancel).toHaveBeenCalled()
  })
})

describe("managing saved reviews", () => {
  it("edits a review in place", async () => {
    const user = userEvent.setup()
    vi.spyOn(reviewRepository, "list").mockResolvedValue([manualReview])
    const update = vi.spyOn(reviewRepository, "update").mockImplementation(async (_profileId, _id, draft) => ({
      ...manualReview, ...draft, updatedAt: "2026-11-30T12:00:00.000Z",
    }))
    render(<ReviewsPage profileId="alex-demo" language="en" />)

    const card = await screen.findByRole("article")
    expect(within(card).getByRole("heading", { name: "Corner Bakery" })).toBeInTheDocument()
    await user.click(within(card).getByRole("button", { name: "Edit" }))
    await user.clear(screen.getByLabelText(/Written review/))
    await user.type(screen.getByLabelText(/Written review/), "Updated notes.")
    await user.click(screen.getByRole("button", { name: "Save changes" }))

    expect(update).toHaveBeenCalledWith("alex-demo", "review-1", expect.objectContaining({ text: "Updated notes." }))
    expect(await screen.findByText("Updated notes.")).toBeInTheDocument()
    expect(screen.getByText(/Edited/)).toBeInTheDocument()
  })

  it("deletes a review only after confirmation", async () => {
    const user = userEvent.setup()
    vi.spyOn(reviewRepository, "list").mockResolvedValue([manualReview])
    const remove = vi.spyOn(reviewRepository, "remove").mockResolvedValue(undefined)
    render(<ReviewsPage profileId="alex-demo" language="en" />)

    const card = await screen.findByRole("article")
    await user.click(within(card).getByRole("button", { name: "Delete" }))
    const dialog = await screen.findByRole("alertdialog", { name: "Delete this review?" })
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }))
    expect(remove).not.toHaveBeenCalled()

    await user.click(within(card).getByRole("button", { name: "Delete" }))
    await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Delete review" }))
    expect(remove).toHaveBeenCalledWith("alex-demo", "review-1")
    await waitFor(() => expect(screen.queryByRole("article")).not.toBeInTheDocument())
    expect(screen.getByRole("heading", { name: "Every place has a story" })).toBeInTheDocument()
  })
})
