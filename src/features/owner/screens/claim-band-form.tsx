import { useEffect, useId, useState, type FormEvent } from "react"

import { Notice } from "@/components/bala/notice"
import { Button } from "@/components/ui/button"
import type { SupportedLanguage } from "@/features/profile/translations"
import { OwnerApiError } from "../owner-api"
import { ownerCopy } from "../owner-copy"
import type { Person } from "../owner-types"
import { useOwnerApi } from "../use-owner-api"
import { RadioField, TextField } from "./editors/fields"
import { WhoWillWear } from "./who-will-wear"

interface ClaimBandFormProps {
  language: SupportedLanguage
  /** Known when the owner tapped the band; otherwise typed from the card. */
  bandId?: string
  initialCode?: string
  /** Preselects the person (e.g. claiming from their profile page). */
  personId?: string
  /** When replacing, this band is disabled after the new one is claimed. */
  replaceBandId?: string
  onClaimed: (personId: string) => void
}

export function ClaimBandForm({ language, bandId, initialCode = "", personId, replaceBandId, onClaimed }: ClaimBandFormProps) {
  const copy = ownerCopy[language]
  const id = useId()
  const { api, refresh } = useOwnerApi()
  const [admins, setAdmins] = useState<Person[] | null>(null)
  const [selected, setSelected] = useState<string | undefined>(personId)
  const [typedBandId, setTypedBandId] = useState("")
  const [code, setCode] = useState(initialCode)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  /** With no one to attach the band to, the code is entered first and the person is created next. */
  const [creatingPerson, setCreatingPerson] = useState(false)

  useEffect(() => {
    let cancelled = false
    api.listPeople().then((people) => {
      if (cancelled) return
      const manageable = people.filter((person) => person.myRole === "admin")
      setAdmins(manageable)
      if (!personId && manageable.length === 1) setSelected(manageable[0].id)
    }).catch(() => { if (!cancelled) setError(copy.errors.loadFailed) })
    return () => { cancelled = true }
  }, [api, personId, copy.errors.loadFailed])

  async function claim(targetPerson: string) {
    setSaving(true)
    setError(null)
    try {
      await api.claimBand({ bandId: (bandId ?? typedBandId).trim(), code, personId: targetPerson })
      if (replaceBandId) await api.disableBand(replaceBandId)
      refresh()
      onClaimed(targetPerson)
    } catch (cause) {
      setError(cause instanceof OwnerApiError ? copy.errors[cause.code] : copy.errors.saveFailed)
      setCreatingPerson(false)
      setSaving(false)
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!(bandId ?? typedBandId).trim() || !code.trim()) return
    if (admins?.length === 0) { setCreatingPerson(true); return }
    if (selected) void claim(selected)
  }

  if (admins === null) return <Notice>{copy.loading}</Notice>
  if (creatingPerson) {
    return <WhoWillWear copy={copy} allowSelf onCreated={(person) => { setAdmins([person]); setSelected(person.id); void claim(person.id) }} />
  }

  return (
    <form onSubmit={submit} className="space-y-5 rounded-2xl border border-border bg-card p-5 sm:p-6" aria-labelledby={`${id}-heading`}>
      <div className="space-y-1">
        <h1 id={`${id}-heading`} className="text-2xl font-bold tracking-tight">{bandId ? copy.bands.claimThisBand : copy.bands.claim}</h1>
        <p className="text-sm text-muted-foreground">{copy.bands.claimIntro}</p>
      </div>
      {!personId && admins.length > 1 && (
        <div role="radiogroup" aria-label={copy.bands.choosePerson} className="space-y-2">
          <p className="text-sm font-semibold">{copy.bands.choosePerson}</p>
          {admins.map((person) => (
            <RadioField key={person.id} name={`${id}-person`} label={person.fullName} checked={selected === person.id} onChange={() => setSelected(person.id)} />
          ))}
        </div>
      )}
      {!bandId && <TextField id={`${id}-band`} label={copy.bands.bandId} value={typedBandId} maxLength={64} onChange={setTypedBandId} />}
      <TextField id={`${id}-code`} label={copy.bands.activationCode} value={code} maxLength={32} autoComplete="one-time-code" onChange={setCode} />
      {error && <Notice tone="danger" emphasis="soft">{error}</Notice>}
      <Button type="submit" size="lg" disabled={saving || (admins.length > 0 && !selected) || !code.trim() || (!bandId && !typedBandId.trim())}>{admins.length === 0 ? copy.continueLabel : copy.bands.claimSubmit}</Button>
    </form>
  )
}
