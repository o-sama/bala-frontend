import { TriangleAlert } from "lucide-react"

import { Notice } from "@/components/bala/notice"
import { translations, type SupportedLanguage } from "@/features/profile/translations"

/** Shown when a link does not match any profile and the demo is displayed instead, so nobody mistakes it for real data. */
export function DemoFallbackNotice({ language }: { language: SupportedLanguage }) {
  return (
    <Notice tone="danger" emphasis="strong" icon={<TriangleAlert aria-hidden="true" />}>
      {translations[language].unknownProfileNotice}
    </Notice>
  )
}
