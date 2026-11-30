import type { SupportedLanguage } from "@/features/profile/translations"
import { BalaWordmark } from "@/features/profile/bala-wordmark"
import { LanguageSelect } from "@/features/profile/language-select"

interface AppHeaderProps {
  language?: SupportedLanguage
  onLanguageChange?: (language: SupportedLanguage) => void
  trailingText?: string
  homeHref?: string
}

export function AppHeader({ language, onLanguageChange, trailingText, homeHref = "#/p/alex-demo" }: AppHeaderProps) {
  return (
    <header className="flex items-center justify-between gap-4">
      <a href={homeHref} className="rounded-lg" aria-label="Bala home">
        <BalaWordmark />
      </a>
      {language && onLanguageChange ? (
        <LanguageSelect value={language} onChange={onLanguageChange} />
      ) : (
        <span className="text-sm text-muted-foreground">{trailingText}</span>
      )}
    </header>
  )
}
