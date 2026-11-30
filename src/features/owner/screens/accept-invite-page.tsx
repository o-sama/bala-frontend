import { useEffect, useState } from "react"

import { Badge } from "@/components/bala/badge"
import { Notice } from "@/components/bala/notice"
import { Button } from "@/components/ui/button"
import type { SupportedLanguage } from "@/features/profile/translations"
import { OwnerApiError, type InviteDetails } from "../owner-api"
import { ownerCopy } from "../owner-copy"
import { useOwnerApi } from "../use-owner-api"
import { goTo } from "../use-owner-route"

export function AcceptInvitePage({ token, language }: { token: string; language: SupportedLanguage }) {
  const copy = ownerCopy[language]
  const { api, accountId, refresh } = useOwnerApi()
  const [invite, setInvite] = useState<InviteDetails | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    api.getInvite(token)
      .then((details) => { if (!cancelled) { setInvite(details); setError(null) } })
      .catch((cause: unknown) => { if (!cancelled) setError(cause instanceof OwnerApiError ? copy.errors[cause.code] : copy.errors.loadFailed) })
    return () => { cancelled = true }
  }, [api, token, accountId, copy.errors])

  async function accept() {
    try {
      await api.acceptInvite(token)
      refresh()
      goTo({ name: "me" })
    } catch (cause) {
      setError(cause instanceof OwnerApiError ? copy.errors[cause.code] : copy.errors.saveFailed)
    }
  }

  if (error) return <Notice tone="danger" emphasis="soft">{error}</Notice>
  if (!invite) return <Notice>{copy.loading}</Notice>
  return (
    <div className="space-y-4 rounded-2xl border border-border bg-card p-5 sm:p-6">
      <h1 className="text-2xl font-bold tracking-tight">{copy.sharing.acceptHeading}</h1>
      <p className="text-sm text-muted-foreground">{copy.sharing.acceptBody}</p>
      <ul className="space-y-2">
        {invite.people.map((person) => (
          <li key={person.personId} className="flex items-center gap-2"><span className="font-medium" dir="auto">{person.name}</span><Badge>{copy.roles[person.role]}</Badge></li>
        ))}
      </ul>
      <Button size="lg" onClick={() => { void accept() }}>{copy.sharing.accept}</Button>
    </div>
  )
}
