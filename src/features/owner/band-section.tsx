import type { SupportedLanguage } from "@/features/profile/translations"
import { OwnerApiProvider } from "./owner-api-provider"
import { BandRoute } from "./screens/band-route"

/** Lazy-loaded entry for band links (#/b/{bandId}), which work even when the owner area is off. */
export function BandSection({ language, onLanguageChange, claimEnabled }: {
  language: SupportedLanguage
  onLanguageChange: (language: SupportedLanguage) => void
  claimEnabled: boolean
}) {
  return (
    <OwnerApiProvider>
      <BandRoute language={language} onLanguageChange={onLanguageChange} claimEnabled={claimEnabled} />
    </OwnerApiProvider>
  )
}
