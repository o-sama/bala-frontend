import { normalizeTags, validateReview, type PlaceReview, type ReviewDraft } from "./review-data"

const DATABASE_NAME = "bala-reviews"
const DATABASE_VERSION = 1
const STORE_NAME = "reviews"
const STORAGE_ERROR = "Reviews could not be accessed on this device. Check your browser storage settings and try again."

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) return reject(new Error(STORAGE_ERROR))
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
    request.onerror = () => reject(new Error(STORAGE_ERROR))
    request.onblocked = () => {
      blocked = true
      reject(new Error("Close other Bala tabs and try again to open your reviews."))
    }
  })
}

async function transaction<T>(mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const database = await openDatabase()
  return new Promise((resolve, reject) => {
    const current = database.transaction(STORE_NAME, mode)
    const request = operation(current.objectStore(STORE_NAME))
    current.oncomplete = () => { database.close(); resolve(request.result) }
    current.onabort = () => { database.close(); reject(new Error("Your reviews could not be saved or loaded. Storage may be full or unavailable. Please try again.")) }
  })
}

export const reviewRepository = {
  async list(profileId: string): Promise<PlaceReview[]> {
    const reviews = await transaction("readonly", (store) => store.index("profileId").getAll(profileId))
    return [...(reviews as PlaceReview[])].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  },
  async save(profileId: string, draft: ReviewDraft): Promise<PlaceReview> {
    const error = validateReview(draft)
    if (error) throw new Error(error)
    if (!profileId.trim()) throw new Error("A profile is required to save a review.")
    // Explicit fields prevent Google names/addresses from accidentally being persisted.
    const review: PlaceReview = {
      id: crypto.randomUUID(), profileId, createdAt: new Date().toISOString(),
      placeId: draft.placeId, overallRating: draft.overallRating, allergyRating: draft.allergyRating,
      text: draft.text.trim(), tags: normalizeTags(draft.tags), photos: draft.photos,
    }
    await transaction("readwrite", (store) => store.add(review))
    return review
  },
}
