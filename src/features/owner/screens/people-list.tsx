import { useEffect, useState } from "react"
import { ChevronRight, Plus, UserRound } from "lucide-react"

import { Badge } from "@/components/bala/badge"
import { IconTile } from "@/components/bala/icon-tile"
import { buttonVariants } from "@/components/ui/button-variants"
import { translations, type SupportedLanguage } from "@/features/profile/translations"
import { ownerCopy } from "../owner-copy"
import { buildOwnerHash } from "../owner-routes"
import type { Person } from "../owner-types"
import { ageOn } from "../public-projection"
import { useOwnerApi } from "../use-owner-api"

function PersonRow({ person, language }: { person: Person; language: SupportedLanguage }) {
  const { api, version } = useOwnerApi()
  const copy = ownerCopy[language]
  const [bandCount, setBandCount] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false
    api.listBands(person.id)
      .then((bands) => { if (!cancelled) setBandCount(bands.filter((band) => band.status === "active").length) })
      .catch(() => { if (!cancelled) setBandCount(0) })
    return () => { cancelled = true }
  }, [api, person.id, version])

  const allergyCount = person.profile.selectedFoodIds.length + person.profile.customFoodAllergies.length
  const summary = person.completedSections.length === 0 ? copy.notSetUp : translations[language].foodAllergyCount(allergyCount)
  const bands = bandCount === null ? null : bandCount === 0 ? copy.noBand : copy.bandCount(bandCount)

  return (
    <li>
      <a href={buildOwnerHash({ name: "person", personId: person.id })} className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 transition-colors hover:bg-muted">
        <IconTile tone="selected"><UserRound /></IconTile>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-semibold" dir="auto">{person.fullName}</span>
            {person.dateOfBirth && <span className="text-sm text-muted-foreground">{copy.ageSummary(ageOn(person.dateOfBirth, new Date()))}</span>}
            {person.myRole !== "admin" && <Badge>{copy.roles[person.myRole]}</Badge>}
          </span>
          <span className="block text-sm text-muted-foreground">{[bands, summary].filter(Boolean).join(" · ")}</span>
        </span>
        <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground rtl:-scale-x-100" />
      </a>
    </li>
  )
}

export function PeopleList({ people, language }: { people: Person[]; language: SupportedLanguage }) {
  const copy = ownerCopy[language]
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">{copy.people}</h1>
        <a href={buildOwnerHash({ name: "addPerson" })} className={buttonVariants()}><Plus aria-hidden="true" className="size-4" />{copy.addPerson}</a>
      </div>
      <ul aria-label={copy.people} className="grid gap-2">
        {people.map((person) => <PersonRow key={person.id} person={person} language={language} />)}
      </ul>
    </div>
  )
}
