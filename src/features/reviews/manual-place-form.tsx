import { useId, useState, type FormEvent } from "react"

import { Button } from "@/components/ui/button"
import type { ReviewCopy } from "./review-copy"
import { MAX_PLACE_ADDRESS_LENGTH, MAX_PLACE_NAME_LENGTH, type SelectedPlace } from "./review-data"

interface ManualPlaceFormProps {
  copy: ReviewCopy
  onSelect: (place: SelectedPlace) => void
}

/** Lets visitors name the place themselves when Google search is unavailable or can't find it. */
export function ManualPlaceForm({ copy, onSelect }: ManualPlaceFormProps) {
  const id = useId()
  const [name, setName] = useState("")
  const [address, setAddress] = useState("")

  function submit(event: FormEvent) {
    event.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) return
    onSelect({ id: "", name: trimmedName, address: address.trim(), source: "manual" })
  }

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
      <div className="space-y-1.5">
        <label htmlFor={`${id}-name`} className="block text-sm font-semibold">{copy.placeName}</label>
        <input id={`${id}-name`} className="review-input" value={name} maxLength={MAX_PLACE_NAME_LENGTH} required autoComplete="off" onChange={(event) => setName(event.target.value)} />
      </div>
      <div className="space-y-1.5">
        <label htmlFor={`${id}-address`} className="block text-sm font-semibold">{copy.placeAddress}</label>
        <input id={`${id}-address`} className="review-input" value={address} maxLength={MAX_PLACE_ADDRESS_LENGTH} autoComplete="off" onChange={(event) => setAddress(event.target.value)} />
      </div>
      <Button type="submit" variant="outline" className="h-[3.1rem]" disabled={!name.trim()}>{copy.usePlace}</Button>
    </form>
  )
}
