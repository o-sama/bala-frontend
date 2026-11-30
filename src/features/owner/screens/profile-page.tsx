import { useEffect, useState } from "react"
import { Check, Circle, Eye, HeartPulse, Pill, ShieldAlert, Smile, UserRound, Users, Watch, WheatOff, type LucideIcon } from "lucide-react"

import { Badge } from "@/components/bala/badge"
import { IconTile } from "@/components/bala/icon-tile"
import { AlertDialog, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { buttonVariants } from "@/components/ui/button-variants"
import type { SupportedLanguage } from "@/features/profile/translations"
import { ownerCopy } from "../owner-copy"
import { buildOwnerHash } from "../owner-routes"
import { checklistSections, type Band, type Member, type Person, type SectionId } from "../owner-types"
import { can } from "../permissions"
import { isChecklistComplete } from "../person-defaults"
import { summarize } from "../profile-summaries"
import { useOwnerApi } from "../use-owner-api"
import { goTo } from "../use-owner-route"

const sectionIcons: Record<SectionId, LucideIcon> = {
  details: UserRound, foods: ShieldAlert, "strict-needs": WheatOff, sensitivities: Smile,
  medicines: Pill, emergency: HeartPulse, visibility: Eye,
}
const cardOrder: SectionId[] = ["details", "foods", "strict-needs", "sensitivities", "medicines", "emergency", "visibility"]

interface ProfilePageProps {
  person: Person
  language: SupportedLanguage
  /** True when this is the only person the account manages (single-adult case). */
  isOnlyPerson: boolean
}

function useBandsAndMembers(personId: string) {
  const { api, version } = useOwnerApi()
  const [bands, setBands] = useState<Band[]>([])
  const [members, setMembers] = useState<Member[]>([])
  useEffect(() => {
    let cancelled = false
    Promise.all([api.listBands(personId), api.listMembers(personId)])
      .then(([nextBands, nextMembers]) => { if (!cancelled) { setBands(nextBands); setMembers(nextMembers) } })
      .catch((cause: unknown) => console.error("Bala could not load bands or members.", cause))
    return () => { cancelled = true }
  }, [api, personId, version])
  return { bands, members }
}

export function ProfilePage({ person, language, isOnlyPerson }: ProfilePageProps) {
  const copy = ownerCopy[language]
  const { api, accountId, refresh } = useOwnerApi()
  const { bands, members } = useBandsAndMembers(person.id)
  const canEditContent = can(person.myRole, "editContent")
  const canManageBands = can(person.myRole, "manageBands")
  const done = checklistSections.filter((section) => person.completedSections.includes(section)).length
  const sectionHash = (section: SectionId) => buildOwnerHash({ name: "section", personId: person.id, section })

  async function deletePerson() {
    await api.deletePerson(person.id)
    refresh()
    goTo({ name: "me" })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight" dir="auto">{person.fullName}</h1>
        <a href={buildOwnerHash({ name: "preview", personId: person.id })} className={buttonVariants({ variant: "outline" })}>
          <Eye aria-hidden="true" className="size-4" />{copy.preview}
        </a>
      </div>

      {canEditContent && !isChecklistComplete(person) && (
        <section className="space-y-3 rounded-2xl border border-primary/30 bg-selected/60 p-5" aria-labelledby="getting-started">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="getting-started" className="text-lg font-bold">{copy.gettingStarted}</h2>
            <p className="text-sm text-muted-foreground">{copy.progress(done, checklistSections.length)}</p>
          </div>
          <ol className="grid gap-1 sm:grid-cols-2">
            {checklistSections.map((section) => {
              const complete = person.completedSections.includes(section)
              return (
                <li key={section}>
                  <a href={sectionHash(section)} className="flex items-center gap-2 rounded-lg py-1 text-sm font-medium hover:underline">
                    {complete ? <Check aria-hidden="true" className="size-4 text-primary" /> : <Circle aria-hidden="true" className="size-4 text-muted-foreground" />}
                    <span className={complete ? "text-muted-foreground line-through" : ""}>{copy.sections[section]}</span>
                  </a>
                </li>
              )
            })}
          </ol>
        </section>
      )}

      <div className="grid gap-3">
        {cardOrder.map((section) => {
          const Icon = sectionIcons[section]
          const editable = section === "visibility" ? can(person.myRole, "editVisibility") : canEditContent
          const notSetUp = section !== "details" && section !== "visibility" && !person.completedSections.includes(section)
          return (
            <section key={section} className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3" aria-labelledby={`card-${section}`}>
              <IconTile><Icon /></IconTile>
              <div className="min-w-0 flex-1">
                <h2 id={`card-${section}`} className="font-semibold">{copy.sections[section]}</h2>
                <p className="truncate text-sm text-muted-foreground" dir="auto">{summarize(person, section, language)}</p>
              </div>
              {editable && (
                <a href={sectionHash(section)} className={buttonVariants({ variant: notSetUp ? "default" : "outline", size: "sm" })}>
                  {notSetUp ? copy.add : copy.edit}<span className="sr-only"> {copy.sections[section]}</span>
                </a>
              )}
            </section>
          )
        })}

        <section className="space-y-2 rounded-2xl border border-border bg-card px-4 py-3" aria-labelledby="card-bands">
          <div className="flex items-center gap-3">
            <IconTile><Watch /></IconTile>
            <h2 id="card-bands" className="flex-1 font-semibold">{copy.bands.heading}</h2>
          </div>
          {bands.length === 0 ? <p className="text-sm text-muted-foreground">{copy.bands.none}</p> : (
            <ul className="space-y-1">
              {bands.map((band) => (
                <li key={band.id} className="flex flex-wrap items-center gap-2 text-sm">
                  <code className="font-mono text-xs text-muted-foreground">{band.id.slice(0, 8)}…</code>
                  <Badge tone={band.status === "active" ? "selected" : "neutral"}>{band.status === "active" ? copy.bands.active : copy.bands.disabled}</Badge>
                  {canManageBands && band.status === "active" && (
                    <span className="ms-auto flex gap-1">
                      <a href={buildOwnerHash({ name: "claimWithCode", personId: person.id, replaceBandId: band.id })} className={buttonVariants({ variant: "ghost", size: "sm" })}>
                        {copy.bands.replace}<span className="sr-only"> {band.id.slice(0, 8)}</span>
                      </a>
                      <AlertDialog>
                        <AlertDialogTrigger className={buttonVariants({ variant: "ghost", size: "sm", className: "text-alert" })}>
                          {copy.bands.disable}<span className="sr-only"> {band.id.slice(0, 8)}</span>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <div className="space-y-1.5">
                            <AlertDialogTitle>{copy.bands.disableTitle}</AlertDialogTitle>
                            <AlertDialogDescription>{copy.bands.disableBody}</AlertDialogDescription>
                          </div>
                          <div className="flex flex-wrap justify-end gap-2">
                            <AlertDialogClose className={buttonVariants({ variant: "outline" })}>{copy.cancel}</AlertDialogClose>
                            <Button className="bg-alert-strong text-white hover:bg-alert-strong/90" onClick={() => { void api.disableBand(band.id).then(refresh) }}>{copy.bands.disable}</Button>
                          </div>
                        </AlertDialogContent>
                      </AlertDialog>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
          {canManageBands && (
            <a href={buildOwnerHash({ name: "claimWithCode", personId: person.id })} className={buttonVariants({ variant: "outline", size: "sm" })}>{copy.bands.claimWithCode}</a>
          )}
        </section>

        <section className="space-y-2 rounded-2xl border border-border bg-card px-4 py-3" aria-labelledby="card-sharing">
          <div className="flex items-center gap-3">
            <IconTile><Users /></IconTile>
            <h2 id="card-sharing" className="flex-1 font-semibold">{copy.sharing.heading}</h2>
          </div>
          <ul className="space-y-1">
            {members.map((member) => (
              <li key={member.accountId} className="flex flex-wrap items-center gap-2 text-sm">
                <span dir="auto">{member.name}</span>
                {member.accountId === accountId && <span className="text-muted-foreground">{copy.sharing.you}</span>}
                <Badge>{copy.roles[member.role]}</Badge>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {isOnlyPerson && (
        <a href={buildOwnerHash({ name: "addPerson" })} className="inline-block text-sm font-semibold text-primary underline-offset-4 hover:underline">
          {copy.manageSomeoneElse}
        </a>
      )}

      {can(person.myRole, "deletePerson") && (
        <div className="border-t border-border pt-5">
          <AlertDialog>
            <AlertDialogTrigger className={buttonVariants({ variant: "ghost", className: "text-alert" })}>{copy.deleteProfile}</AlertDialogTrigger>
            <AlertDialogContent>
              <div className="space-y-1.5">
                <AlertDialogTitle>{copy.deleteTitle(person.fullName)}</AlertDialogTitle>
                <AlertDialogDescription>{copy.deleteBody}</AlertDialogDescription>
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                <AlertDialogClose className={buttonVariants({ variant: "outline" })}>{copy.cancel}</AlertDialogClose>
                <Button className="bg-alert-strong text-white hover:bg-alert-strong/90" onClick={() => { void deletePerson() }}>{copy.deleteProfile}</Button>
              </div>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      )}
    </div>
  )
}
