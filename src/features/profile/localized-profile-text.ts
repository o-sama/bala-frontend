import type { LocalizedProfileText } from "@/features/profile/profile-data"
import { supportedLanguages, type SupportedLanguage } from "@/features/profile/translations"

/** The epinephrine location in the reader's language, falling back like other owner text; language unknown for legacy plain strings. */
export function localizeEpinephrineLocation(info: { epinephrineLocation?: string; epinephrineLocationTranslations?: LocalizedProfileText }, language: SupportedLanguage) {
  return localizeProfileText(info.epinephrineLocationTranslations, language)
    ?? (info.epinephrineLocation ? { text: info.epinephrineLocation, language } : undefined)
}

export function localizeProfileText(value: LocalizedProfileText | undefined, language: SupportedLanguage) {
  for (const candidate of [language, "en" as const, ...supportedLanguages]) {
    const text = value?.[candidate]?.trim()
    if (text) return { text, language: candidate }
  }
  return undefined
}
