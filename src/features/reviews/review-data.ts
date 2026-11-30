export const MAX_PHOTOS = 5
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024
export const MAX_REVIEW_LENGTH = 2000
export const MAX_TAGS = 8
export const MAX_TAG_LENGTH = 30
export const MAX_PLACE_NAME_LENGTH = 100
export const MAX_PLACE_ADDRESS_LENGTH = 200
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"]
export const RATINGS = [1, 2, 3, 4, 5] as const

export interface ReviewPhoto {
  id: string
  blob: Blob
}

/** A place the visitor typed in themselves (no Google lookup). User-authored, so it may be stored. */
export interface ManualPlace {
  name: string
  address: string
}

export interface ReviewDraft {
  /** Google place ID, or "" when the review is for a manual place. */
  placeId: string
  manualPlace?: ManualPlace
  overallRating: number
  allergyRating: number | null
  text: string
  tags: string[]
  photos: ReviewPhoto[]
}

export interface PlaceReview extends ReviewDraft {
  id: string
  profileId: string
  createdAt: string
  updatedAt?: string
}

// Google details stay in memory; only the exempt place ID is stored with reviews.
export interface SelectedPlace {
  id: string
  name: string
  address: string
  source: "google" | "manual"
}

export function normalizeTags(tags: string[]) {
  return tags.map((tag) => tag.trim()).filter((tag, index, all) => (
    tag.length > 0 && all.findIndex((other) => other.toLowerCase() === tag.toLowerCase()) === index
  ))
}

export type ReviewErrorCode =
  | "missingPlace" | "invalidOverallRating" | "invalidAllergyRating" | "missingText" | "textTooLong"
  | "invalidTags" | "tooManyPhotos" | "invalidPhotoType" | "emptyPhoto" | "photoTooLarge" | "invalidPhotos"
  | "photoUnreadable" | "missingProfile" | "storageUnavailable" | "storageBlocked" | "storageFailed"
  | "saveFailed" | "loadFailed" | "invalidPlace" | "reviewNotFound" | "deleteFailed"

/** Carries a translatable code; UI resolves it through reviewCopy so no English leaks into other languages. */
export class ReviewError extends Error {
  readonly code: ReviewErrorCode

  constructor(code: ReviewErrorCode, options?: ErrorOptions) {
    super(code, options)
    this.name = "ReviewError"
    this.code = code
  }
}

/** Maps any thrown value to a known code, falling back when the cause is not a ReviewError. */
export function toReviewErrorCode(cause: unknown, fallback: ReviewErrorCode): ReviewErrorCode {
  return cause instanceof ReviewError ? cause.code : fallback
}

function isRating(value: number) {
  return RATINGS.some((rating) => rating === value)
}

export function validateReview(draft: ReviewDraft): ReviewErrorCode | null {
  const manualName = draft.manualPlace?.name.trim() ?? ""
  if (!draft.placeId.trim() && !manualName) return "missingPlace"
  if (draft.manualPlace && (manualName.length > MAX_PLACE_NAME_LENGTH || draft.manualPlace.address.trim().length > MAX_PLACE_ADDRESS_LENGTH)) {
    return "invalidPlace"
  }
  if (!isRating(draft.overallRating)) return "invalidOverallRating"
  if (draft.allergyRating !== null && !isRating(draft.allergyRating)) return "invalidAllergyRating"
  if (!draft.text.trim()) return "missingText"
  if (draft.text.length > MAX_REVIEW_LENGTH) return "textTooLong"
  if (draft.tags.length > MAX_TAGS || draft.tags.some((tag) => !tag.trim() || tag.length > MAX_TAG_LENGTH)) {
    return "invalidTags"
  }
  if (draft.photos.length > MAX_PHOTOS) return "tooManyPhotos"
  if (draft.photos.some(({ blob }) => !PHOTO_TYPES.includes(blob.type) || blob.size > MAX_PHOTO_BYTES || blob.size === 0)) {
    return "invalidPhotos"
  }
  return null
}

export function validatePhotoFiles(files: File[], existingCount: number): ReviewErrorCode | null {
  if (files.length + existingCount > MAX_PHOTOS) return "tooManyPhotos"
  if (files.some((file) => !PHOTO_TYPES.includes(file.type))) return "invalidPhotoType"
  if (files.some((file) => file.size === 0)) return "emptyPhoto"
  if (files.some((file) => file.size > MAX_PHOTO_BYTES)) return "photoTooLarge"
  return null
}
