import { describe, expect, it } from "vitest"
import { normalizeTags, validateReview, validatePhotoFiles, MAX_PHOTO_BYTES } from "./review-data"

const draft = { placeId: "google-place-id", overallRating: 4, allergyRating: null, text: "Helpful staff.", tags: ["Date night"], photos: [] }

describe("review validation", () => {
  it("requires a Google place and a whole-number overall rating", () => {
    expect(validateReview(draft)).toBeNull()
    expect(validateReview({ ...draft, placeId: "" })).toMatch(/choose a place/i)
    for (const rating of [0, 6, 2.5, NaN]) {
      expect(validateReview({ ...draft, overallRating: rating })).toMatch(/overall rating/i)
    }
  })

  it("allows unassessed allergy accommodation but validates supplied scores", () => {
    expect(validateReview({ ...draft, allergyRating: null })).toBeNull()
    expect(validateReview({ ...draft, allergyRating: 0 })).toMatch(/allergy accommodation/i)
    expect(validateReview({ ...draft, text: " " })).toMatch(/written review/i)
    expect(validateReview({ ...draft, text: "a".repeat(2001) })).toMatch(/2,000/)
  })

  it("normalizes tags without losing the user's spelling", () => {
    expect(normalizeTags([" Date night ", "date NIGHT", "", "Helpful staff"])).toEqual(["Date night", "Helpful staff"])
    expect(validateReview({ ...draft, tags: ["x".repeat(31)] })).toMatch(/tags/i)
  })

  it("limits photos to supported images, size and count", () => {
    const photo = new File(["image"], "meal.png", { type: "image/png" })
    expect(validatePhotoFiles([photo], 0)).toBeNull()
    expect(validatePhotoFiles([photo], 5)).toMatch(/5 photos/i)
    expect(validatePhotoFiles([new File(["<svg/>"], "image.svg", { type: "image/svg+xml" })], 0)).toMatch(/JPEG, PNG or WebP/i)
    expect(validatePhotoFiles([{ type: "image/jpeg", size: MAX_PHOTO_BYTES + 1 } as File], 0)).toMatch(/5 MB/i)
    expect(validatePhotoFiles([new File([], "empty.png", { type: "image/png" })], 0)).toMatch(/empty/i)
  })
})
