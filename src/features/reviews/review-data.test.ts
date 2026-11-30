import { describe, expect, it } from "vitest"
import { normalizeTags, validateReview, validatePhotoFiles, MAX_PHOTO_BYTES } from "./review-data"

const draft = { placeId: "google-place-id", overallRating: 4, allergyRating: null, text: "Helpful staff.", tags: ["Date night"], photos: [] }

describe("review validation", () => {
  it("requires a Google place and a whole-number overall rating", () => {
    expect(validateReview(draft)).toBeNull()
    expect(validateReview({ ...draft, placeId: "" })).toBe("missingPlace")
    for (const rating of [0, 6, 2.5, NaN]) {
      expect(validateReview({ ...draft, overallRating: rating })).toBe("invalidOverallRating")
    }
  })

  it("allows unassessed allergy accommodation but validates supplied scores", () => {
    expect(validateReview({ ...draft, allergyRating: null })).toBeNull()
    expect(validateReview({ ...draft, allergyRating: 0 })).toBe("invalidAllergyRating")
    expect(validateReview({ ...draft, text: " " })).toBe("missingText")
    expect(validateReview({ ...draft, text: "a".repeat(2001) })).toBe("textTooLong")
  })

  it("normalizes tags without losing the user's spelling", () => {
    expect(normalizeTags([" Date night ", "date NIGHT", "", "Helpful staff"])).toEqual(["Date night", "Helpful staff"])
    expect(validateReview({ ...draft, tags: ["x".repeat(31)] })).toBe("invalidTags")
  })

  it("limits photos to supported images, size and count", () => {
    const photo = new File(["image"], "meal.png", { type: "image/png" })
    expect(validatePhotoFiles([photo], 0)).toBeNull()
    expect(validatePhotoFiles([photo], 5)).toBe("tooManyPhotos")
    expect(validatePhotoFiles([new File(["<svg/>"], "image.svg", { type: "image/svg+xml" })], 0)).toBe("invalidPhotoType")
    expect(validatePhotoFiles([{ type: "image/jpeg", size: MAX_PHOTO_BYTES + 1 } as File], 0)).toBe("photoTooLarge")
    expect(validatePhotoFiles([new File([], "empty.png", { type: "image/png" })], 0)).toBe("emptyPhoto")
  })
})
