import { normalizeTags, ReviewError, validateReview, type PlaceReview, type ReviewDraft } from "./review-data"

const DATABASE_NAME = "bala-reviews"
const DATABASE_VERSION = 1
const STORE_NAME = "reviews"

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) return reject(new ReviewError("storageUnavailable"))
    let blocked = false
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION)
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME, { keyPath: "id" }).createIndex("profileId", "profileId")
    }
    request.onsuccess = () => {
      const database = request.result
      if (blocked) { database.close(); return }
      database.onversionchange = () => database.close()
      resolve(database)
    }
    request.onerror = () => reject(new ReviewError("storageUnavailable", { cause: request.error }))
    request.onblocked = () => {
      blocked = true
      reject(new ReviewError("storageBlocked"))
    }
  })
}

async function transaction<T>(mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const database = await openDatabase()
  return new Promise((resolve, reject) => {
    const current = database.transaction(STORE_NAME, mode)
    const request = operation(current.objectStore(STORE_NAME))
    current.oncomplete = () => { database.close(); resolve(request.result) }
    current.onabort = () => { database.close(); reject(new ReviewError("storageFailed", { cause: current.error })) }
  })
}

function toStoredFields(draft: ReviewDraft) {
  // Explicit fields prevent Google names/addresses from accidentally being persisted;
  // only user-authored manual places keep their name and address.
  return {
    placeId: draft.manualPlace ? "" : draft.placeId,
    manualPlace: draft.manualPlace
      ? { name: draft.manualPlace.name.trim(), address: draft.manualPlace.address.trim() }
      : undefined,
    overallRating: draft.overallRating,
    allergyRating: draft.allergyRating,
    text: draft.text.trim(),
    tags: normalizeTags(draft.tags),
    photos: draft.photos,
  }
}

/** Loads a review only if it belongs to the given profile; profile IDs scope storage, they are not authorization. */
async function getOwnedReview(profileId: string, reviewId: string): Promise<PlaceReview> {
  const review = await transaction("readonly", (store) => store.get(reviewId)) as PlaceReview | undefined
  if (!review || review.profileId !== profileId) throw new ReviewError("reviewNotFound")
  return review
}

export const reviewRepository = {
  async list(profileId: string): Promise<PlaceReview[]> {
    const reviews = await transaction("readonly", (store) => store.index("profileId").getAll(profileId))
    return [...(reviews as PlaceReview[])].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  },
  async save(profileId: string, draft: ReviewDraft): Promise<PlaceReview> {
    const error = validateReview(draft)
    if (error) throw new ReviewError(error)
    if (!profileId.trim()) throw new ReviewError("missingProfile")
    const review: PlaceReview = { id: crypto.randomUUID(), profileId, createdAt: new Date().toISOString(), ...toStoredFields(draft) }
    await transaction("readwrite", (store) => store.add(review))
    return review
  },
  async update(profileId: string, reviewId: string, draft: ReviewDraft): Promise<PlaceReview> {
    const error = validateReview(draft)
    if (error) throw new ReviewError(error)
    const existing = await getOwnedReview(profileId, reviewId)
    const review: PlaceReview = {
      id: existing.id, profileId: existing.profileId, createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(), ...toStoredFields(draft),
    }
    await transaction("readwrite", (store) => store.put(review))
    return review
  },
  async remove(profileId: string, reviewId: string): Promise<void> {
    await getOwnedReview(profileId, reviewId)
    await transaction("readwrite", (store) => store.delete(reviewId))
  },
}
