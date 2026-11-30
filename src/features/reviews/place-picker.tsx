import { useEffect, useRef, useState } from "react"
import { ChevronDown, MapPin, PenLine, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { hasMapsConfiguration, loadGoogleMaps, toSelectedPlace, type GooglePlace } from "./google-maps"
import type { SupportedLanguage } from "@/features/profile/translations"
import { reviewCopy, type ReviewCopy } from "./review-copy"
import type { SelectedPlace } from "./review-data"
import { IconTile } from "@/components/bala/icon-tile"
import { Notice } from "@/components/bala/notice"
import { ManualPlaceForm } from "./manual-place-form"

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
  const [showManual, setShowManual] = useState(false)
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
      <section className="space-y-4 rounded-2xl border border-border bg-card p-5 sm:p-6" aria-labelledby="manual-place-heading">
        <div className="flex items-start gap-3">
          <IconTile tone="selected"><MapPin /></IconTile>
          <div>
            <h2 id="manual-place-heading" className="text-lg font-bold">{reviewCopy[language].manualHeading}</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">{copy.unavailableBody}</p>
          </div>
        </div>
        <ManualPlaceForm copy={reviewCopy[language]} onSelect={onSelect} />
      </section>
    )
  }

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-card p-5 sm:p-6" aria-labelledby="place-search-heading">
      <h2 id="place-search-heading" className="flex items-center gap-2.5 text-lg font-bold">
        <IconTile><Search /></IconTile>
        {copy.findPlace}
      </h2>
      <div ref={searchRef} />
      <Notice tone={failed ? "danger" : "neutral"} role="status">{copy[status]}</Notice>
      {failed && <Button variant="outline" onClick={() => { setFailed(false); setStatus("loading"); setAttempt((current) => current + 1) }}>{reviewCopy[language].tryAgain}</Button>}
      <div ref={mapRef} className={`place-map ${failed ? "hidden" : ""}`} aria-label={copy.mapLabel} />
      {/* Fallback when search can't find the place or Maps fails to load. */}
      <div className="border-t border-border pt-4">
        <button
          type="button"
          aria-expanded={showManual || failed}
          aria-controls="manual-place-panel"
          onClick={() => setShowManual((open) => !open)}
          className="flex items-center gap-2 rounded-lg text-sm font-semibold text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        >
          <PenLine aria-hidden="true" className="size-4" />
          {reviewCopy[language].manualToggle}
          <ChevronDown aria-hidden="true" className={`size-4 transition-transform ${showManual || failed ? "rotate-180" : ""}`} />
        </button>
        {(showManual || failed) && (
          <div id="manual-place-panel" className="mt-3">
            <ManualPlaceForm copy={reviewCopy[language]} onSelect={onSelect} />
          </div>
        )}
      </div>
    </section>
  )
}
