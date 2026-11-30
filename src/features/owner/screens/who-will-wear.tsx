import { useEffect, useId, useState, type FormEvent } from "react"

import { Notice } from "@/components/bala/notice"
import { Button } from "@/components/ui/button"
import { OwnerApiError } from "../owner-api"
import type { OwnerCopy } from "../owner-copy"
import type { Person, Relationship } from "../owner-types"
import { useOwnerApi } from "../use-owner-api"

interface WhoWillWearProps {
  copy: OwnerCopy
  /** False once the account already has its own ("Me") profile. */
  allowSelf: boolean
  onCreated: (person: Person) => void
}

/** First-run and "Add a person" step: who the profile is for, and their name. */
export function WhoWillWear({ copy, allowSelf, onCreated }: WhoWillWearProps) {
  const { api } = useOwnerApi()
  const id = useId()
  const [relationship, setRelationship] = useState<Relationship | null>(allowSelf ? null : "cared-for")
  const [name, setName] = useState("")
  const [accountName, setAccountName] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    api.currentAccount().then((account) => { if (!cancelled) setAccountName(account.name) }).catch(() => {})
    return () => { cancelled = true }
  }, [api])

  function choose(next: Relationship) {
    setRelationship(next)
    setName(next === "self" ? accountName : "")
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!relationship || !name.trim()) return
    setSaving(true)
    setError(null)
    try {
      onCreated(await api.createPerson({ fullName: name, relationship }))
    } catch (cause) {
      setError(cause instanceof OwnerApiError ? copy.errors[cause.code] : copy.errors.saveFailed)
      setSaving(false)
    }
  }

  const optionClass = "flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-card p-4 has-checked:border-primary has-checked:bg-selected has-focus-visible:ring-2 has-focus-visible:ring-ring"

  return (
    <form onSubmit={(event) => { void submit(event) }} className="space-y-5 rounded-2xl border border-border bg-card p-5 sm:p-6" aria-labelledby={`${id}-heading`}>
      <h1 id={`${id}-heading`} className="text-2xl font-bold tracking-tight">{copy.whoWillWear}</h1>
      {allowSelf && (
        <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-labelledby={`${id}-heading`}>
          <label className={optionClass}>
            <input type="radio" name={`${id}-relationship`} className="mt-1 size-4 accent-primary" checked={relationship === "self"} onChange={() => choose("self")} />
            <span className="font-semibold">{copy.relationship.self}</span>
          </label>
          <label className={optionClass}>
            <input type="radio" name={`${id}-relationship`} className="mt-1 size-4 accent-primary" checked={relationship === "cared-for"} onChange={() => choose("cared-for")} />
            <span>
              <span className="block font-semibold">{copy.relationship.caredFor}</span>
              <span className="block text-sm text-muted-foreground">{copy.relationship.caredForHint}</span>
            </span>
          </label>
        </div>
      )}
      {relationship && (
        <div className="space-y-1.5">
          <label htmlFor={`${id}-name`} className="block text-sm font-semibold">{relationship === "self" ? copy.yourName : copy.theirName}</label>
          <input id={`${id}-name`} className="review-input" value={name} maxLength={120} autoComplete="name" onChange={(event) => setName(event.target.value)} />
        </div>
      )}
      {error && <Notice tone="danger" emphasis="soft">{error}</Notice>}
      <Button type="submit" size="lg" disabled={!relationship || !name.trim() || saving}>{copy.continueLabel}</Button>
    </form>
  )
}
