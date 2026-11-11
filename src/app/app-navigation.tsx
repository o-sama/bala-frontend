import { MapPin, NotebookPen, UserRound } from "lucide-react"
import { buildRouteHash, type AppRoute } from "./use-hash-route"

const items = [
  { route: "profile", label: "Profile", icon: UserRound },
  { route: "places", label: "Places", icon: MapPin },
  { route: "reviews", label: "My reviews", icon: NotebookPen },
] as const

export function AppNavigation({ route, profileId }: { route: AppRoute; profileId: string }) {
  return (
    <nav aria-label="Main navigation" className="app-navigation" dir="ltr" lang="en">
      {items.map(({ route: target, label, icon: Icon }) => (
        <a key={target} href={buildRouteHash(target, profileId)} aria-current={route === target ? "page" : undefined} className={`nav-item ${route === target ? "nav-item-active" : ""}`}><Icon aria-hidden="true" className="size-5" /><span>{label}</span></a>
      ))}
    </nav>
  )
}
