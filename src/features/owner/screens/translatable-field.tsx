import { useId, useState } from "react"
import { Plus, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { ProfileLanguage } from "@/features/profile/profile-data"
import { supportedLanguages, translations, type SupportedLanguage } from "@/features/profile/translations"
import { ownerCopy } from "../owner-copy"
import type { LocalizedText } from "../owner-types"

interface TranslatableFieldProps {
  label: string
  value: LocalizedText | undefined
  onChange: (value: LocalizedText | undefined) => void
  /** The owner's UI language: the original language for text written here first. */
  uiLanguage: SupportedLanguage
}

const languageName = (language: string) => translations[language as SupportedLanguage].languageName

/** Owner free text written once, with optional per-language translations. Empty text clears the value. */
export function TranslatableField({ label, value, onChange, uiLanguage }: TranslatableFieldProps) {
  const id = useId()
  const copy = ownerCopy[uiLanguage]
  const original = value?.original ?? uiLanguage
  const values = value?.values ?? {}
  const translationLanguages = (Object.keys(values) as ProfileLanguage[]).filter((language) => language !== original)
  const available = supportedLanguages.filter((language) => language !== original && !translationLanguages.includes(language))
  const [picking, setPicking] = useState(false)

  function update(language: ProfileLanguage, text: string | undefined) {
    const next = { ...values }
    if (text === undefined) delete next[language]
    else next[language] = text
    const hasText = Object.values(next).some((entry) => entry?.trim())
    onChange(hasText || Object.keys(next).length > 1 ? { original, values: next } : undefined)
  }

  return (
    <div className="space-y-2">
      <label htmlFor={`${id}-original`} className="block text-sm font-semibold">{label}</label>
      <input id={`${id}-original`} className="review-input" value={values[original] ?? ""} maxLength={200} onChange={(event) => update(original, event.target.value)} />
      {translationLanguages.map((language) => (
        <div key={language} className="flex items-end gap-2 ps-4">
          <div className="min-w-0 flex-1 space-y-1">
            <label htmlFor={`${id}-${language}`} className="block text-xs font-semibold text-muted-foreground">{copy.translation.inLanguage(languageName(language))}</label>
            <input id={`${id}-${language}`} lang={language} dir="auto" className="review-input" value={values[language] ?? ""} maxLength={200} onChange={(event) => update(language, event.target.value)} />
          </div>
          <Button type="button" variant="ghost" size="icon" aria-label={copy.translation.remove(languageName(language))} onClick={() => update(language, undefined)}>
            <X aria-hidden="true" className="size-4" />
          </Button>
        </div>
      ))}
      {available.length > 0 && (picking ? (
        <div className="ps-4">
          <Select items={Object.fromEntries(available.map((language) => [language, languageName(language)]))} onValueChange={(next) => {
            if (next) { update(next as ProfileLanguage, ""); setPicking(false) }
          }}>
            <SelectTrigger aria-label={copy.translation.language} className="h-10 min-w-44"><SelectValue placeholder={copy.translation.language} /></SelectTrigger>
            <SelectContent align="start">
              {available.map((language) => <SelectItem key={language} value={language}>{languageName(language)}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      ) : (
        <Button type="button" variant="ghost" size="sm" className="-ms-2 text-primary" onClick={() => setPicking(true)}>
          <Plus aria-hidden="true" className="size-4" />{copy.translation.add}
        </Button>
      ))}
    </div>
  )
}
