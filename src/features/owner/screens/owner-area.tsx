import { useEffect, useState } from "react"

import { Notice } from "@/components/bala/notice"
import { translations, type SupportedLanguage } from "@/features/profile/translations"
import { OwnerApiError, type OwnerErrorCode } from "../owner-api"
import { ownerCopy } from "../owner-copy"
import type { Person } from "../owner-types"
import { useOwnerApi } from "../use-owner-api"
import { goTo, useOwnerRoute } from "../use-owner-route"
import { DevAccountSwitcher } from "./dev-account-switcher"
import { PeopleList } from "./people-list"
import { ProfilePage } from "./profile-page"
import { ProfilePreview } from "./profile-preview"
import { ClaimBandForm } from "./claim-band-form"
import { InvitePage } from "./invite-page"
import { AcceptInvitePage } from "./accept-invite-page"
import { SectionScreen } from "./section-screen"
import { WhoWillWear } from "./who-will-wear"

type Loaded = { status: "loading" } | { status: "error"; code: OwnerErrorCode | "loadFailed" } | { status: "ready"; people: Person[] }

function usePeople(): Loaded {
  const { api, version, accountId } = useOwnerApi()
  const [state, setState] = useState<Loaded>({ status: "loading" })
  useEffect(() => {
    let cancelled = false
    api.listPeople()
      .then((people) => { if (!cancelled) setState({ status: "ready", people }) })
      .catch((cause: unknown) => {
        console.error("Bala could not load profiles.", cause)
        if (!cancelled) setState({ status: "error", code: cause instanceof OwnerApiError ? cause.code : "loadFailed" })
      })
    return () => { cancelled = true }
  }, [api, version, accountId])
  return state
}

/** The owner area (#/me/...): routes to first run, the people list or a profile. */
interface OwnerAreaProps {
  language: SupportedLanguage
  onLanguageChange?: (language: SupportedLanguage) => void
}

export function OwnerArea({ language, onLanguageChange = () => {} }: OwnerAreaProps) {
  const copy = ownerCopy[language]
  const route = useOwnerRoute()
  const people = usePeople()
  const { refresh } = useOwnerApi()

  function content() {
    if (people.status === "loading") return <Notice>{copy.loading}</Notice>
    if (people.status === "error") return <Notice tone="danger" emphasis="soft">{copy.errors[people.code]}</Notice>
    const list = people.people
    const hasSelf = list.some((person) => person.relationship === "self" && person.myRole === "admin")
    const onCreated = (person: Person) => { refresh(); goTo({ name: "person", personId: person.id }) }

    if (!route || route.name === "me") {
      if (list.length === 0) return <WhoWillWear copy={copy} allowSelf onCreated={onCreated} />
      if (list.length === 1) return <ProfilePage person={list[0]} language={language} isOnlyPerson />
      return <PeopleList people={list} language={language} />
    }
    if (route.name === "addPerson") return <WhoWillWear copy={copy} allowSelf={!hasSelf} onCreated={onCreated} />
    if (route.name === "person") {
      const person = list.find((candidate) => candidate.id === route.personId)
      if (!person) return <Notice tone="danger" emphasis="soft">{copy.errors.notFound}</Notice>
      return <ProfilePage person={person} language={language} isOnlyPerson={list.length === 1} />
    }
    if (route.name === "invite") return <InvitePage people={list} language={language} />
    if (route.name === "acceptInvite") return <AcceptInvitePage token={route.token} language={language} />
    if (route.name === "claimWithCode") {
      return <ClaimBandForm language={language} personId={route.personId} replaceBandId={route.replaceBandId} onClaimed={(personId) => goTo({ name: "person", personId })} />
    }
    if (route.name === "section") {
      const person = list.find((candidate) => candidate.id === route.personId)
      if (!person) return <Notice tone="danger" emphasis="soft">{copy.errors.notFound}</Notice>
      return <SectionScreen person={person} section={route.section} language={language} />
    }
    return null
  }

  // The preview renders the real public/staff pages, which bring their own <main>.
  if (route?.name === "preview" && people.status === "ready") {
    const person = people.people.find((candidate) => candidate.id === route.personId)
    if (person) return <ProfilePreview person={person} language={language} onLanguageChange={onLanguageChange} />
  }

  return (
    <main className="page space-y-6" dir={translations[language].direction}>
      {!import.meta.env.PROD && <DevAccountSwitcher label={copy.signedInAs} />}
      {content()}
    </main>
  )
}
