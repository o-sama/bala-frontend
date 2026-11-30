import { useEffect, useState } from "react"
import { CircleSlash } from "lucide-react"

import type { ProfileSection } from "@/app/use-hash-route"
import { IconTile } from "@/components/bala/icon-tile"
import { Notice } from "@/components/bala/notice"
import { PublicProfilePage } from "@/features/profile/public-profile-page"
import { StaffViewPage } from "@/features/profile/staff-view-page"
import { translations, type SupportedLanguage } from "@/features/profile/translations"
import type { BandLookup } from "../owner-api"
import { ownerCopy } from "../owner-copy"
import { useOwnerApi } from "../use-owner-api"
import { goTo, useOwnerRoute } from "../use-owner-route"
import { ClaimBandForm } from "./claim-band-form"

interface BandRouteProps {
  language: SupportedLanguage
  onLanguageChange?: (language: SupportedLanguage) => void
  /** Claiming needs the owner area (and, later, sign-in). */
  claimEnabled: boolean
}

/** What a band's own link (#/b/{bandId}) opens: its profile, a claim prompt, or "not active". */
export function BandRoute({ language, onLanguageChange = () => {}, claimEnabled }: BandRouteProps) {
  const copy = ownerCopy[language]
  const route = useOwnerRoute()
  const { api, version } = useOwnerApi()
  const bandId = route?.name === "band" || route?.name === "bandClaim" ? route.bandId : undefined
  const [lookup, setLookup] = useState<BandLookup | null>(null)
  const [view, setView] = useState<"public" | "staff">("public")
  const [section, setSection] = useState<ProfileSection>("food")

  useEffect(() => {
    if (!bandId) return
    let cancelled = false
    api.getBand(bandId).then((result) => { if (!cancelled) setLookup(result) }).catch(() => { if (!cancelled) setLookup({ status: "disabled" }) })
    return () => { cancelled = true }
  }, [api, bandId, version])

  const shell = (children: React.ReactNode) => <main className="page space-y-6" dir={translations[language].direction}>{children}</main>

  if (!bandId || !lookup) return shell(<Notice>{copy.loading}</Notice>)
  if (lookup.status === "active") {
    return view === "public"
      ? <PublicProfilePage profile={lookup.publicProfile} language={language} activeSection={section} onActiveSectionChange={setSection} onShowToStaff={(next) => { setSection(next); setView("staff") }} />
      : <StaffViewPage profile={lookup.publicProfile} language={language} onLanguageChange={onLanguageChange} section={section} onBack={() => setView("public")} />
  }
  if (lookup.status === "disabled") {
    return shell(
      <div className="grid justify-items-center gap-3 rounded-2xl border border-border bg-card px-5 py-12 text-center">
        <IconTile tone="alert" size="lg"><CircleSlash /></IconTile>
        <h1 className="text-2xl font-bold">{copy.bands.unavailableTitle}</h1>
        <p className="max-w-sm text-sm text-muted-foreground">{copy.bands.unavailableBody}</p>
      </div>,
    )
  }
  if (!claimEnabled) return shell(<Notice emphasis="soft">{copy.bands.setupUnavailable}</Notice>)
  return shell(
    <ClaimBandForm language={language} bandId={bandId} initialCode={route?.name === "bandClaim" ? route.code : undefined}
      onClaimed={(personId) => goTo({ name: "person", personId })} />,
  )
}
