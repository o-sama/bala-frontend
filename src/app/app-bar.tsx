import { AppNavigation } from "@/app/app-navigation"
import type { ThemePreference } from "@/app/theme"
import { buildRouteHash, type AppRoute } from "@/app/use-hash-route"
import { BalaWordmark } from "@/features/profile/bala-wordmark"
import { LanguageSelect } from "@/features/profile/language-select"
import { ThemeSelect } from "@/features/profile/theme-select"
import type { SupportedLanguage } from "@/features/profile/translations"

interface AppBarProps {
  route: AppRoute
  profileId: string
  language: SupportedLanguage
  onLanguageChange: (language: SupportedLanguage) => void
  theme: ThemePreference
  onThemeChange: (theme: ThemePreference) => void
}

/**
 * The single app bar: wordmark, main navigation and viewer controls. On narrow screens the
 * navigation detaches to a bottom bar (see .app-navigation in globals.css).
 */
export function AppBar({ route, profileId, language, onLanguageChange, theme, onThemeChange }: AppBarProps) {
  return (
    <header className="app-bar">
      <div className="app-bar-inner">
        <a href={buildRouteHash("profile", profileId)} className="rounded-lg" aria-label="Bala home">
          <BalaWordmark />
        </a>
        <AppNavigation route={route} profileId={profileId} language={language} />
        <div className="ms-auto flex items-center gap-2">
          <ThemeSelect value={theme} onChange={onThemeChange} language={language} />
          <LanguageSelect value={language} onChange={onLanguageChange} />
        </div>
      </div>
    </header>
  )
}
