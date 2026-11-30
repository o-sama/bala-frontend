import { Languages } from "lucide-react"

import { cn } from "@/lib/utils"
import { translations, type SupportedLanguage } from "@/features/profile/translations"

interface OriginalLanguageMarkerProps {
  /** The language the shown text is actually in. */
  sourceLanguage: string
  viewerLanguage: SupportedLanguage
  className?: string
}

/** Shown beside owner-written text that has no translation in the reader's language, so nobody assumes it was translated. */
export function OriginalLanguageMarker({ sourceLanguage, viewerLanguage, className }: OriginalLanguageMarkerProps) {
  if (sourceLanguage === viewerLanguage || !(sourceLanguage in translations)) return null
  const languageName = translations[sourceLanguage as SupportedLanguage].languageName
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-medium text-muted-foreground", className)}>
      <Languages aria-hidden="true" className="size-3.5 shrink-0" />
      {translations[viewerLanguage].writtenIn(languageName)}
    </span>
  )
}
