import { Monitor, Moon, Sun, type LucideIcon } from "lucide-react"

import { themePreferences, type ThemePreference } from "@/app/theme"
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select"
import { translations, type SupportedLanguage } from "@/features/profile/translations"

const icons: Record<ThemePreference, LucideIcon> = { system: Monitor, light: Sun, dark: Moon }

interface ThemeSelectProps {
  value: ThemePreference
  onChange: (preference: ThemePreference) => void
  language: SupportedLanguage
}

/** Icon-only appearance picker; the trigger shows the current choice's icon. */
export function ThemeSelect({ value, onChange, language }: ThemeSelectProps) {
  const copy = translations[language]
  const Icon = icons[value]

  return (
    <Select dir={copy.direction} value={value} onValueChange={(next) => onChange(next as ThemePreference)}>
      <SelectTrigger aria-label={`${copy.appearance}: ${copy.themes[value]}`} className="size-10 justify-center px-0 [&>svg:last-child]:hidden">
        <Icon aria-hidden="true" className="size-4" />
      </SelectTrigger>
      <SelectContent align="end">
        {themePreferences.map((preference) => {
          const ItemIcon = icons[preference]
          return (
            <SelectItem key={preference} value={preference}>
              <span className="flex items-center gap-2"><ItemIcon aria-hidden="true" className="size-4" />{copy.themes[preference]}</span>
            </SelectItem>
          )
        })}
      </SelectContent>
    </Select>
  )
}
