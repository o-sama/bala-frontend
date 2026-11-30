import { useId, useState, type FormEvent } from "react"

import { Notice } from "@/components/bala/notice"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { SupportedLanguage } from "@/features/profile/translations"
import { OwnerApiError } from "../owner-api"
import { ownerCopy } from "../owner-copy"
import { buildOwnerHash } from "../owner-routes"
import type { Person, Role } from "../owner-types"
import { useOwnerApi } from "../use-owner-api"
import { CheckboxField, TextField } from "./editors/fields"

const roles: Role[] = ["viewer", "editor", "admin"]

/** Invite an adult: choose which of the people you administer they get, and a role for each (viewer by default). */
export function InvitePage({ people, language }: { people: Person[]; language: SupportedLanguage }) {
  const copy = ownerCopy[language]
  const id = useId()
  const { api, refresh } = useOwnerApi()
  const administered = people.filter((person) => person.myRole === "admin")
  const [email, setEmail] = useState("")
  const [access, setAccess] = useState<Record<string, Role>>({})
  const [link, setLink] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const chosen = Object.keys(access)
  const roleItems = Object.fromEntries(roles.map((role) => [role, copy.roles[role]]))

  function toggle(personId: string, on: boolean) {
    const next = { ...access }
    if (on) next[personId] = next[personId] ?? "viewer"
    else delete next[personId]
    setAccess(next)
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    try {
      const invite = await api.createInvite({ email, access: chosen.map((personId) => ({ personId, role: access[personId] })) })
      refresh()
      setLink(`${window.location.origin}${window.location.pathname}${buildOwnerHash({ name: "acceptInvite", token: invite.id })}`)
    } catch (cause) {
      setError(cause instanceof OwnerApiError ? copy.errors[cause.code] : copy.errors.saveFailed)
    }
  }

  if (link) {
    return (
      <div className="space-y-4 rounded-2xl border border-border bg-card p-5 sm:p-6">
        <Notice emphasis="soft">{copy.sharing.inviteSaved}</Notice>
        <label htmlFor={`${id}-link`} className="block text-sm font-semibold">{copy.sharing.inviteLink}</label>
        <input id={`${id}-link`} readOnly className="review-input font-mono text-sm" value={link} onFocus={(event) => event.currentTarget.select()} />
        <a href={buildOwnerHash({ name: "me" })} className="inline-block text-sm font-semibold text-primary hover:underline">{copy.backToProfile}</a>
      </div>
    )
  }

  return (
    <form onSubmit={(event) => { void submit(event) }} className="space-y-5 rounded-2xl border border-border bg-card p-5 sm:p-6" aria-labelledby={`${id}-heading`}>
      <h1 id={`${id}-heading`} className="text-2xl font-bold tracking-tight">{copy.sharing.inviteHeading}</h1>
      <TextField id={`${id}-email`} type="email" label={copy.sharing.email} value={email} autoComplete="email" maxLength={254} onChange={setEmail} />
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-semibold">{copy.sharing.whichProfiles}</legend>
        <CheckboxField label={copy.sharing.everyone} checked={administered.length > 0 && chosen.length === administered.length}
          onChange={(on) => setAccess(on ? Object.fromEntries(administered.map((person) => [person.id, access[person.id] ?? "viewer"])) : {})} />
        {administered.map((person) => (
          <div key={person.id} className="flex flex-wrap items-center gap-2">
            <div className="min-w-0 flex-1"><CheckboxField label={person.fullName} checked={person.id in access} onChange={(on) => toggle(person.id, on)} /></div>
            {person.id in access && (
              <Select items={roleItems} value={access[person.id]} onValueChange={(next) => { if (next) setAccess({ ...access, [person.id]: next as Role }) }}>
                <SelectTrigger aria-label={`${copy.sharing.role}: ${person.fullName}`} className="h-10"><SelectValue /></SelectTrigger>
                <SelectContent>{roles.map((role) => <SelectItem key={role} value={role}>{copy.roles[role]}</SelectItem>)}</SelectContent>
              </Select>
            )}
          </div>
        ))}
      </fieldset>
      {error && <Notice tone="danger" emphasis="soft">{error}</Notice>}
      <Button type="submit" size="lg" disabled={!email.trim() || chosen.length === 0}>{copy.sharing.sendInvite}</Button>
    </form>
  )
}
