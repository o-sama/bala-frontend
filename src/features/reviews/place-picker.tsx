import { useEffect, useRef, useState } from "react"
import { MapPin, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { hasMapsConfiguration, loadGoogleMaps, toSelectedPlace, type GooglePlace } from "./google-maps"
import type { SelectedPlace } from "./review-data"

interface PlacePickerProps { onSelect: (place: SelectedPlace | null) => void }
const INITIAL_CENTER = { lat: 43.6532, lng: -79.3832 }

export function PlacePicker({ onSelect }: PlacePickerProps) {
  const searchRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<HTMLDivElement>(null)
  const onSelectRef = useRef(onSelect)
  const [status, setStatus] = useState("Loading Google Maps…")
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => { onSelectRef.current = onSelect }, [onSelect])

  useEffect(() => {
    if (!hasMapsConfiguration()) return
    let disposed = false
    let disposeMap: (() => void) | undefined
    let selectionVersion = 0
    const authError = () => { setFailed(true); setStatus("Google Maps is unavailable. Please try again later.") }
    window.addEventListener("bala:maps-auth-error", authError)
    async function initialize() {
      try {
        const maps = await loadGoogleMaps()
        if (disposed || !mapRef.current || !searchRef.current) return
        const map = new maps.Map(mapRef.current, {
          center: INITIAL_CENTER, zoom: 12, mapId: import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID",
          mapTypeControl: false, streetViewControl: false, fullscreenControl: false, gestureHandling: "cooperative",
        })
        const marker = new maps.marker.AdvancedMarkerElement({ map })
        const search = new maps.places.PlaceAutocompleteElement()
        search.setAttribute("aria-label", "Search for a place")
        search.style.width = "100%"
        searchRef.current.replaceChildren(search)
        const select = async (event: Event) => {
          const version = ++selectionVersion
          onSelectRef.current(null)
          setStatus("Loading place details…")
          try {
            const { placePrediction } = event as Event & { placePrediction: { toPlace(): GooglePlace } }
            const place = placePrediction.toPlace()
            await place.fetchFields({ fields: ["displayName", "formattedAddress", "location"] })
            if (disposed || version !== selectionVersion) return
            if (place.location) { map.setCenter(place.location); map.setZoom(16); marker.position = place.location }
            marker.title = place.displayName || "Selected place"
            onSelectRef.current(toSelectedPlace(place))
            setStatus("Place selected. Add your review below.")
          } catch {
            if (!disposed && version === selectionVersion) setStatus("This place could not be loaded. Please select a place again.")
          }
        }
        const clearSelection = () => { selectionVersion += 1; onSelectRef.current(null) }
        search.addEventListener("input", clearSelection)
        const searchError = () => setStatus("Place search is unavailable. Check your connection and try again.")
        search.addEventListener("gmp-select", select)
        search.addEventListener("gmp-error", searchError)
        disposeMap = () => {
          search.removeEventListener("input", clearSelection)
          search.removeEventListener("gmp-select", select)
          search.removeEventListener("gmp-error", searchError)
          search.remove()
          marker.map = null
          maps.event.clearInstanceListeners(map)
        }
        setStatus("Search for a restaurant, café, or another place you visited.")
      } catch {
        if (!disposed) { setFailed(true); setStatus("Google Maps could not load. Check your connection and try again.") }
      }
    }
    void initialize()
    return () => { disposed = true; disposeMap?.(); window.removeEventListener("bala:maps-auth-error", authError) }
  }, [attempt])

  if (!hasMapsConfiguration()) {
    return (
      <section className="map-placeholder" aria-label="Place search unavailable">
        <div className="grid size-14 place-items-center rounded-2xl bg-background text-primary"><MapPin className="size-7" /></div>
        <h2 className="text-xl font-bold">Your next good find starts here</h2>
        <p className="max-w-md text-sm leading-relaxed text-muted-foreground">Google Maps search is not connected yet. Once connected, choose an existing place and share your experience.</p>
      </section>
    )
  }

  return (
    <section className="space-y-3" aria-label="Find a place">
      <div className="flex items-center gap-2 font-bold"><Search className="size-4" /><span>Find a place</span></div>
      <div ref={searchRef} />
      <p role="status" className="text-sm text-muted-foreground">{status}</p>
      {failed && <Button variant="outline" onClick={() => { setFailed(false); setStatus("Loading Google Maps…"); setAttempt((current) => current + 1) }}>Try again</Button>}
      <div ref={mapRef} className={`place-map ${failed ? "hidden" : ""}`} aria-label="Google map of places" />
    </section>
  )
}
