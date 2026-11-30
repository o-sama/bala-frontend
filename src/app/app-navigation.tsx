import { MapPin, NotebookPen, UserRound } from "lucide-react"

import type { SupportedLanguage } from "@/features/profile/translations"
import { reviewCopy } from "@/features/reviews/review-copy"
import { buildRouteHash, type AppRoute } from "./use-hash-route"

const items = [
  { route: "profile", labelKey: "profile", icon: UserRound },
  { route: "places", labelKey: "places", icon: MapPin },
  { route: "reviews", labelKey: "reviews", icon: NotebookPen },
] as const

interface AppNavigationProps {
  route: AppRoute
  profileId: string
  language: SupportedLanguage
}

export function AppNavigation({ route, profileId, language }: AppNavigationProps) {
  const copy = reviewCopy[language].nav

  return (
    <nav aria-label={copy.label} className="app-navigation">
      {items.map(({ route: target, labelKey, icon: Icon }) => (
        <a
          key={target}
          href={buildRouteHash(target, profileId)}
          aria-current={route === target ? "page" : undefined}
          className={`nav-item ${route === target ? "nav-item-active" : ""}`}
        >
          <Icon aria-hidden="true" className="size-5" />
          <span>{copy[labelKey]}</span>
        </a>
      ))}
    </nav>
  )
}
