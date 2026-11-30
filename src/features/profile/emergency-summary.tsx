import type { MouseEvent } from "react"
import { ChevronDown, HeartPulse, Phone } from "lucide-react"

import { EMERGENCY_HEADING_ID, telHref } from "@/features/profile/emergency-links"
import { localizeEpinephrineLocation } from "@/features/profile/localized-profile-text"
import { OriginalLanguageMarker } from "@/features/profile/original-language-marker"
import type { EmergencyInfo } from "@/features/profile/profile-data"
import { translations, type SupportedLanguage } from "@/features/profile/translations"

function jumpToEmergencyDetails(event: MouseEvent<HTMLAnchorElement>) {
  event.preventDefault()
  const heading = document.getElementById(EMERGENCY_HEADING_ID)
  heading?.scrollIntoView({ behavior: "instant", block: "start" })
  heading?.focus()
}

interface EmergencySummaryProps {
  emergencyInfo: EmergencyInfo
  language: SupportedLanguage
}

/**
 * Compact emergency strip for narrow screens, where the full emergency card sits below the allergy list.
 * Wide layouts already show the full card beside the allergies, so the strip is hidden there.
 */
export function EmergencySummary({ emergencyInfo, language }: EmergencySummaryProps) {
  const copy = translations[language]
  const location = localizeEpinephrineLocation(emergencyInfo, language)
  const contactLabel = emergencyInfo.contactName || emergencyInfo.contactPhone

  return (
    <aside
      aria-label={copy.emergencyInformation}
      className="space-y-3 rounded-2xl border border-alert/30 bg-alert/5 px-4 py-3 wide:hidden"
    >
      <div className="flex items-start gap-3 text-alert">
        <HeartPulse aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        <div className="min-w-0">
          <p className="font-bold">{emergencyInfo.carriesEpinephrine ? copy.carriesEpinephrine : copy.emergencyInformation}</p>
          {emergencyInfo.carriesEpinephrine && location && (
            <p className="text-sm text-foreground">
              <span lang={location.language} dir="auto">{location.text}</span>
              <OriginalLanguageMarker sourceLanguage={location.language} viewerLanguage={language} className="ms-2" />
            </p>
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {emergencyInfo.contactPhone && (
          <a
            href={telHref(emergencyInfo.contactPhone)}
            aria-label={`${copy.emergencyContact}: ${contactLabel}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-alert-strong px-4 py-2 text-sm font-bold text-white"
          >
            <Phone aria-hidden="true" className="size-4 shrink-0" />
            {contactLabel}
          </a>
        )}
        <a
          href={`#${EMERGENCY_HEADING_ID}`}
          onClick={jumpToEmergencyDetails}
          className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-alert/30 bg-card px-4 py-2 text-sm font-bold text-alert"
        >
          {copy.emergencyDetails}
          <ChevronDown aria-hidden="true" className="size-4 shrink-0" />
        </a>
      </div>
    </aside>
  )
}
