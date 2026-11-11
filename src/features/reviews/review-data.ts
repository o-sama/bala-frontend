export const MAX_PHOTOS = 5
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024
export const MAX_REVIEW_LENGTH = 2000
export const MAX_TAGS = 8
export const MAX_TAG_LENGTH = 30
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"]
export const RATINGS = [1, 2, 3, 4, 5] as const

export interface ReviewPhoto {
  id: string
  blob: Blob
}

export interface ReviewDraft {
  placeId: string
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
}

// Google details stay in memory; only the exempt place ID is stored with reviews.
export interface SelectedPlace {
  id: string
  name: string
  address: string
}

export function normalizeTags(tags: string[]) {
  return tags.map((tag) => tag.trim()).filter((tag, index, all) => (
    tag.length > 0 && all.findIndex((other) => other.toLowerCase() === tag.toLowerCase()) === index
  ))
}

function isRating(value: number) {
  return RATINGS.some((rating) => rating === value)
}

export function validateReview(draft: ReviewDraft): string | null {
  if (!draft.placeId.trim()) return "Choose a place from Google Maps first."
  if (!isRating(draft.overallRating)) return "Choose an overall rating from 1 to 5."
  if (draft.allergyRating !== null && !isRating(draft.allergyRating)) return "Choose an allergy accommodation rating from 1 to 5, or Not assessed."
  if (!draft.text.trim()) return "Add a written review about your visit."
  if (draft.text.length > MAX_REVIEW_LENGTH) return "Keep your written review within 2,000 characters."
  if (draft.tags.length > MAX_TAGS || draft.tags.some((tag) => !tag.trim() || tag.length > MAX_TAG_LENGTH)) {
    return "Use up to 8 tags, with 30 characters per tag."
  }
  if (draft.photos.length > MAX_PHOTOS) return "Choose up to 5 photos."
  if (draft.photos.some(({ blob }) => !PHOTO_TYPES.includes(blob.type) || blob.size > MAX_PHOTO_BYTES || blob.size === 0)) {
    return "Each photo must be a non-empty JPEG, PNG or WebP up to 5 MB."
  }
  return null
}

export function validatePhotoFiles(files: File[], existingCount: number): string | null {
  if (files.length + existingCount > MAX_PHOTOS) return "Choose up to 5 photos."
  if (files.some((file) => !PHOTO_TYPES.includes(file.type))) return "Choose JPEG, PNG or WebP photos."
  if (files.some((file) => file.size === 0)) return "One of these photos is empty. Choose another image."
  if (files.some((file) => file.size > MAX_PHOTO_BYTES)) return "Each photo must be 5 MB or smaller."
  return null
}
