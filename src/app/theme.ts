import { useEffect, useState } from "react"

import { readPreference, writePreference } from "@/app/viewer-preferences"

export const themePreferences = ["system", "light", "dark"] as const
export type ThemePreference = (typeof themePreferences)[number]
export type Theme = "light" | "dark"

// Keep in sync with the inline script in index.html, which applies the theme before first paint.
const STORAGE_KEY = "bala.theme"
const DARK_QUERY = "(prefers-color-scheme: dark)"
/** Browser UI colour (address bar, status bar) per theme; matches the page background. */
const BROWSER_THEME_COLORS: Record<Theme, string> = { light: "#f5f8f6", dark: "#0b110e" }

export function resolveTheme(preference: ThemePreference, systemPrefersDark: boolean): Theme {
  if (preference === "system") return systemPrefersDark ? "dark" : "light"
  return preference
}

function applyTheme(theme: Theme) {
  const root = document.documentElement
  root.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", BROWSER_THEME_COLORS[theme])
}

function readThemePreference(): ThemePreference {
  const saved = readPreference(STORAGE_KEY)
  return themePreferences.find((preference) => preference === saved) ?? "system"
}

/** The viewer's light/dark choice; "system" follows the device setting live. */
export function useThemePreference() {
  const [preference, setPreference] = useState<ThemePreference>(readThemePreference)

  useEffect(() => {
    const query = typeof window.matchMedia === "function" ? window.matchMedia(DARK_QUERY) : undefined
    const apply = () => applyTheme(resolveTheme(preference, query?.matches ?? false))
    apply()
    if (preference !== "system" || !query) return
    query.addEventListener("change", apply)
    return () => query.removeEventListener("change", apply)
  }, [preference])

  function updatePreference(next: ThemePreference) {
    setPreference(next)
    writePreference(STORAGE_KEY, next)
  }

  return [preference, updatePreference] as const
}
