import { useEffect, useRef, useState } from "react"
import { MapPin, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { hasMapsConfiguration, loadGoogleMaps, toSelectedPlace, type GooglePlace } from "./google-maps"
import type { SupportedLanguage } from "@/features/profile/translations"
import { reviewCopy, type ReviewCopy } from "./review-copy"
import type { SelectedPlace } from "./review-data"

interface PlacePickerProps { onSelect: (place: SelectedPlace | null) => void; language: SupportedLanguage }
type PickerStatus = Exclude<keyof ReviewCopy["picker"], "findPlace" | "searchLabel" | "mapLabel" | "unavailableLabel" | "unavailableHeading" | "unavailableBody">
const INITIAL_CENTER = { lat: 43.6532, lng: -79.3832 }

export function PlacePicker({ onSelect, language }: PlacePickerProps) {
  const copy = reviewCopy[language].picker
  const languageRef = useRef(language)
  const searchRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<HTMLDivElement>(null)
  const onSelectRef = useRef(onSelect)
  const [status, setStatus] = useState<PickerStatus>("loading")
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => { onSelectRef.current = onSelect }, [onSelect])

  useEffect(() => {
    if (!hasMapsConfiguration()) return
    let disposed = false
    let disposeMap: (() => void) | undefined
    let selectionVersion = 0
    const authError = () => { setFailed(true); setStatus("authFailed") }
    window.addEventListener("bala:maps-auth-error", authError)
    async function initialize() {
      try {
        const maps = await loadGoogleMaps(languageRef.current)
        if (disposed || !mapRef.current || !searchRef.current) return
        const map = new maps.Map(mapRef.current, {
          center: INITIAL_CENTER, zoom: 12, mapId: import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID",
          mapTypeControl: false, streetViewControl: false, fullscreenControl: false, gestureHandling: "cooperative",
        })
        const marker = new maps.marker.AdvancedMarkerElement({ map })
        const search = new maps.places.PlaceAutocompleteElement()
        search.setAttribute("aria-label", reviewCopy[languageRef.current].picker.searchLabel)
        search.style.width = "100%"
        searchRef.current.replaceChildren(search)
        const select = async (event: Event) => {
          const version = ++selectionVersion
          onSelectRef.current(null)
          setStatus("loadingDetails")
          try {
            const { placePrediction } = event as Event & { placePrediction: { toPlace(): GooglePlace } }
            const place = placePrediction.toPlace()
            await place.fetchFields({ fields: ["displayName", "formattedAddress", "location"] })
            if (disposed || version !== selectionVersion) return
            if (place.location) { map.setCenter(place.location); map.setZoom(16); marker.position = place.location }
            marker.title = place.displayName || ""
            onSelectRef.current(toSelectedPlace(place))
            setStatus("selected")
          } catch {
            if (!disposed && version === selectionVersion) setStatus("placeLoadFailed")
          }
        }
        const clearSelection = () => { selectionVersion += 1; onSelectRef.current(null) }
        search.addEventListener("input", clearSelection)
        const searchError = () => setStatus("searchUnavailable")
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
        setStatus("ready")
      } catch {
        if (!disposed) { setFailed(true); setStatus("loadFailed") }
      }
    }
    void initialize()
    return () => { disposed = true; disposeMap?.(); window.removeEventListener("bala:maps-auth-error", authError) }
  }, [attempt])

  if (!hasMapsConfiguration()) {
    return (
      <section className="map-placeholder" aria-label={copy.unavailableLabel}>
        <div className="grid size-14 place-items-center rounded-2xl bg-background text-primary"><MapPin className="size-7" /></div>
        <h2 className="text-xl font-bold">{copy.unavailableHeading}</h2>
        <p className="max-w-md text-sm leading-relaxed text-muted-foreground">{copy.unavailableBody}</p>
      </section>
    )
  }

  return (
    <section className="space-y-3" aria-label={copy.findPlace}>
      <div className="flex items-center gap-2 font-bold"><Search className="size-4" /><span>{copy.findPlace}</span></div>
      <div ref={searchRef} />
      <p role="status" className="text-sm text-muted-foreground">{copy[status]}</p>
      {failed && <Button variant="outline" onClick={() => { setFailed(false); setStatus("loading"); setAttempt((current) => current + 1) }}>{reviewCopy[language].tryAgain}</Button>}
      <div ref={mapRef} className={`place-map ${failed ? "hidden" : ""}`} aria-label={copy.mapLabel} />
    </section>
  )
}
