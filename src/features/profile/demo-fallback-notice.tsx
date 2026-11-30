import { TriangleAlert } from "lucide-react"

import { translations, type SupportedLanguage } from "@/features/profile/translations"

/** Shown when a link does not match any profile and the demo is displayed instead, so nobody mistakes it for real data. */
export function DemoFallbackNotice({ language }: { language: SupportedLanguage }) {
  return (
    <p role="alert" className="flex items-start gap-3 rounded-2xl border-2 border-alert bg-alert/10 px-4 py-3 text-sm font-bold leading-snug text-alert">
      <TriangleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <span>{translations[language].unknownProfileNotice}</span>
    </p>
  )
}
