import { useState } from "react"
import { ArrowLeft, Eye } from "lucide-react"

import type { ProfileSection } from "@/app/use-hash-route"
import { buttonVariants } from "@/components/ui/button-variants"
import { PublicProfilePage } from "@/features/profile/public-profile-page"
import { StaffViewPage } from "@/features/profile/staff-view-page"
import type { SupportedLanguage } from "@/features/profile/translations"
import { cn } from "@/lib/utils"
import { ownerCopy } from "../owner-copy"
import { buildOwnerHash } from "../owner-routes"
import type { Person } from "../owner-types"
import { toPublicProfile } from "../public-projection"

interface ProfilePreviewProps {
  person: Person
  language: SupportedLanguage
  onLanguageChange: (language: SupportedLanguage) => void
}

/** What a scanner and staff will see, built from the same public projection the band link uses. */
export function ProfilePreview({ person, language, onLanguageChange }: ProfilePreviewProps) {
  const copy = ownerCopy[language]
  const [view, setView] = useState<"public" | "staff">("public")
  const [section, setSection] = useState<ProfileSection>("food")
  const profile = toPublicProfile(person, new Date())
  const toggle = (value: "public" | "staff", label: string) => (
    <button type="button" aria-pressed={view === value} onClick={() => setView(value)}
      className={cn("min-h-10 rounded-xl px-4 text-sm font-semibold transition-colors", view === value ? "bg-card text-foreground shadow-sm ring-1 ring-border dark:bg-selected" : "text-muted-foreground hover:text-foreground")}>
      {label}
    </button>
  )

  return (
    <div>
      <div className="page space-y-3 pb-0">
        <a href={buildOwnerHash({ name: "person", personId: person.id })} className={buttonVariants({ variant: "ghost", size: "sm", className: "-ms-3" })}>
          <ArrowLeft aria-hidden="true" className="size-4 rtl:rotate-180" />{copy.backToProfile}
        </a>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-selected/60 px-4 py-3">
          <p className="flex items-center gap-2 text-sm font-semibold"><Eye aria-hidden="true" className="size-4 shrink-0" />{copy.previewBanner}</p>
          <div className="flex gap-1 rounded-2xl bg-muted p-1">
            {toggle("public", copy.publicView)}
            {toggle("staff", copy.staffView)}
          </div>
        </div>
      </div>
      {view === "public" ? (
        <PublicProfilePage profile={profile} language={language} activeSection={section} onActiveSectionChange={setSection} onShowToStaff={(next) => { setSection(next); setView("staff") }} />
      ) : (
        <StaffViewPage profile={profile} language={language} onLanguageChange={onLanguageChange} section={section} onBack={() => setView("public")} />
      )}
    </div>
  )
}
