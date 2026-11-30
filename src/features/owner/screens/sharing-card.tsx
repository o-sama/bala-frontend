import { useEffect, useState } from "react"
import { Users } from "lucide-react"

import { Badge } from "@/components/bala/badge"
import { IconTile } from "@/components/bala/icon-tile"
import { Notice } from "@/components/bala/notice"
import { AlertDialog, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { buttonVariants } from "@/components/ui/button-variants"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { SupportedLanguage } from "@/features/profile/translations"
import { OwnerApiError } from "../owner-api"
import { ownerCopy } from "../owner-copy"
import { buildOwnerHash } from "../owner-routes"
import type { Invite, Member, Person, Role } from "../owner-types"
import { can } from "../permissions"
import { useOwnerApi } from "../use-owner-api"
import { goTo } from "../use-owner-route"

const roles: Role[] = ["viewer", "editor", "admin"]

/** "Shared with": members and their roles; admins manage roles and invites, others can leave. */
export function SharingCard({ person, language }: { person: Person; language: SupportedLanguage }) {
  const copy = ownerCopy[language]
  const { api, accountId, version, refresh } = useOwnerApi()
  const [members, setMembers] = useState<Member[]>([])
  const [invites, setInvites] = useState<Invite[]>([])
  const [error, setError] = useState<string | null>(null)
  const isAdmin = can(person.myRole, "manageSharing")
  const adminCount = members.filter((member) => member.role === "admin").length
  const roleItems = Object.fromEntries(roles.map((role) => [role, copy.roles[role]]))

  useEffect(() => {
    let cancelled = false
    Promise.all([api.listMembers(person.id), api.listInvites(person.id)])
      .then(([nextMembers, nextInvites]) => { if (!cancelled) { setMembers(nextMembers); setInvites(nextInvites) } })
      .catch((cause: unknown) => console.error("Bala could not load sharing.", cause))
    return () => { cancelled = true }
  }, [api, person.id, version])

  async function run(action: () => Promise<void>) {
    setError(null)
    try {
      await action()
      refresh()
    } catch (cause) {
      setError(cause instanceof OwnerApiError ? copy.errors[cause.code] : copy.errors.saveFailed)
    }
  }

  return (
    <section className="space-y-3 rounded-2xl border border-border bg-card px-4 py-3" aria-labelledby="card-sharing">
      <div className="flex items-center gap-3">
        <IconTile><Users /></IconTile>
        <h2 id="card-sharing" className="flex-1 font-semibold">{copy.sharing.heading}</h2>
        {isAdmin && <a href={buildOwnerHash({ name: "invite" })} className={buttonVariants({ variant: "outline", size: "sm" })}>{copy.sharing.invite}</a>}
      </div>
      <ul className="divide-y divide-border">
        {members.map((member) => {
          const isSelf = member.accountId === accountId
          const isLastAdmin = member.role === "admin" && adminCount === 1
          return (
            <li key={member.accountId} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-sm">
              <span className="min-w-0 flex-1">
                <span className="font-medium" dir="auto">{member.name}</span>{isSelf && <span className="ms-1 text-muted-foreground">{copy.sharing.you}</span>}
                {member.email && <span className="block text-xs text-muted-foreground">{member.email}</span>}
                {isAdmin && isLastAdmin && members.length > 1 && <span className="block text-xs text-muted-foreground">{copy.sharing.lastAdmin}</span>}
              </span>
              {isAdmin && !isLastAdmin ? (
                <Select items={roleItems} value={member.role} onValueChange={(next) => { if (next) void run(() => api.setRole(person.id, member.accountId, next as Role)) }}>
                  <SelectTrigger aria-label={`${copy.sharing.role}: ${member.name}`} className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>{roles.map((role) => <SelectItem key={role} value={role}>{copy.roles[role]}</SelectItem>)}</SelectContent>
                </Select>
              ) : (
                <Badge>{copy.roles[member.role]}</Badge>
              )}
              {isAdmin && !isSelf && !isLastAdmin && (
                <Button variant="ghost" size="sm" className="text-alert" onClick={() => { void run(() => api.removeMember(person.id, member.accountId)) }}>
                  {copy.sharing.remove}<span className="sr-only"> {member.name}</span>
                </Button>
              )}
            </li>
          )
        })}
        {invites.map((invite) => (
          <li key={invite.id} className="flex flex-wrap items-center gap-3 py-2 text-sm">
            <span className="min-w-0 flex-1"><span className="font-medium">{invite.email}</span><span className="block text-xs text-muted-foreground">{copy.sharing.pending}</span></span>
            <Button variant="ghost" size="sm" onClick={() => { void run(() => api.revokeInvite(invite.id)) }}>{copy.sharing.revoke}<span className="sr-only"> {invite.email}</span></Button>
          </li>
        ))}
      </ul>
      {error && <Notice tone="danger" emphasis="soft">{error}</Notice>}
      {!isAdmin && (
        <AlertDialog>
          <AlertDialogTrigger className={buttonVariants({ variant: "ghost", size: "sm", className: "text-alert" })}>{copy.sharing.leave}</AlertDialogTrigger>
          <AlertDialogContent>
            <div className="space-y-1.5">
              <AlertDialogTitle>{copy.sharing.leaveTitle(person.fullName)}</AlertDialogTitle>
              <AlertDialogDescription>{copy.sharing.leaveBody}</AlertDialogDescription>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <AlertDialogClose className={buttonVariants({ variant: "outline" })}>{copy.cancel}</AlertDialogClose>
              <Button className="bg-alert-strong text-white hover:bg-alert-strong/90" onClick={() => { void run(async () => { await api.leave(person.id); goTo({ name: "me" }) }) }}>{copy.sharing.leave}</Button>
            </div>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </section>
  )
}
