import type { SelectedPlace } from "./review-data"

interface MapLocation { lat(): number; lng(): number }
export interface GooglePlace {
  id: string
  displayName?: string
  formattedAddress?: string
  location?: MapLocation
  fetchFields(options: { fields: string[] }): Promise<unknown>
}
export interface GoogleMap {
  setCenter(location: MapLocation): void
  setZoom(zoom: number): void
}
export interface GoogleMarker { position?: MapLocation; title: string; map: GoogleMap | null }
export interface MapsApi {
  Map: new (element: HTMLElement, options: Record<string, unknown>) => GoogleMap
  marker: { AdvancedMarkerElement: new (options: { map: GoogleMap }) => GoogleMarker }
  places: {
    PlaceAutocompleteElement: new (options?: Record<string, unknown>) => HTMLElement
    Place: new (options: { id: string }) => GooglePlace
  }
  event: { clearInstanceListeners(instance: unknown): void }
}

declare global {
  interface Window {
    google?: { maps: MapsApi }
    __balaMapsReady?: () => void
    gm_authFailure?: () => void
  }
}

const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim()
const LOAD_TIMEOUT_MS = 15000
let mapsPromise: Promise<MapsApi> | undefined

export function hasMapsConfiguration() {
  return Boolean(API_KEY || window.google?.maps)
}

/** The SDK fixes its UI language at first load; later language switches keep that language until reload. */
export function loadGoogleMaps(language?: string): Promise<MapsApi> {
  if (window.google?.maps?.places && window.google.maps.marker) return Promise.resolve(window.google.maps)
  if (mapsPromise) return mapsPromise
  if (!API_KEY) return Promise.reject(new Error("Place search is not connected yet."))

  mapsPromise = new Promise<MapsApi>((resolve, reject) => {
    const script = document.createElement("script")
    const fail = () => {
      window.clearTimeout(timeout)
      script.remove()
      mapsPromise = undefined
      reject(new Error("Google Maps could not load. Check your connection and try again."))
    }
    const timeout = window.setTimeout(fail, LOAD_TIMEOUT_MS)
    window.gm_authFailure = () => {
      fail()
      window.dispatchEvent(new Event("bala:maps-auth-error"))
    }
    window.__balaMapsReady = () => {
      window.clearTimeout(timeout)
      if (!window.google?.maps) return fail()
      resolve(window.google.maps)
    }
    const query = new URLSearchParams({ key: API_KEY, loading: "async", callback: "__balaMapsReady", libraries: "places,marker", v: "weekly" })
    if (language) query.set("language", language)
    script.src = `https://maps.googleapis.com/maps/api/js?${query}`
    script.async = true
    script.onerror = fail
    document.head.appendChild(script)
  })
  return mapsPromise
}

export function toSelectedPlace(place: GooglePlace): SelectedPlace {
  return { id: place.id, name: place.displayName || "Selected place", address: place.formattedAddress || "", source: "google" }
}

export async function fetchPlaceDetails(placeId: string) {
  const maps = await loadGoogleMaps()
  const place = new maps.places.Place({ id: placeId })
  await place.fetchFields({ fields: ["displayName", "formattedAddress"] })
  return toSelectedPlace(place)
}

export function googleMapsLink(placeId: string) {
  const query = new URLSearchParams({ api: "1", query: "Place", query_place_id: placeId })
  return `https://www.google.com/maps/search/?${query}`
}
