import { useEffect, useState } from "react"

import { shouldBlockNavigation } from "@/app/navigation-guard"
import { resolveOwnerRoute, type OwnerRoute } from "@/features/owner/owner-routes"

export type AppRoute = "profile" | "staff" | "owner" | "band" | "places" | "reviews"
export type ProfileSection = "food" | "medicine"

const defaultProfileId = "alex-demo"

export function resolveProfileId(hash: string) {
  // #/owner/{id} links from the removed setup prototype still resolve to that profile.
  return hash.match(/^#\/(?:p|owner)\/([^/]+)/)?.[1] ?? defaultProfileId
}

export function resolveProfileSection(hash: string): ProfileSection {
  const segments = hash.replace(/^#\//, "").split("/")
  const section = segments[2] === "staff" ? segments[3] : segments[2]
  return section === "medicine" ? "medicine" : "food"
}

export function buildRouteHash(route: AppRoute, profileId: string, section: ProfileSection = "food") {
  const encodedProfileId = encodeURIComponent(profileId)
  if (route === "places" || route === "reviews") return `#/p/${encodedProfileId}/${route}`
  if (route === "staff") return `#/p/${encodedProfileId}/staff/${section}`
  if (route === "owner") return "#/me"
  if (section === "medicine") return `#/p/${encodedProfileId}/medicine`
  return `#/p/${encodedProfileId}`
}

export function resolveRoute(hash: string, ownerSetupEnabled: boolean): AppRoute {
  if (/^#\/p\/[^/]+\/places\/?$/.test(hash)) return "places"
  if (/^#\/p\/[^/]+\/reviews\/?$/.test(hash)) return "reviews"
  if (/^#\/p\/[^/]+\/staff(?:\/|$)/.test(hash)) return "staff"
  if (/^#\/b\/[^/]+/.test(hash)) return "band"
  if (/^#\/me(?:\/|$)/.test(hash) && ownerSetupEnabled) return "owner"
  return "profile"
}

export function useHashRoute(ownerSetupEnabled: boolean) {
  const [route, setRoute] = useState<AppRoute>(() => resolveRoute(window.location.hash, ownerSetupEnabled))
  const [profileId, setProfileId] = useState(() => resolveProfileId(window.location.hash))
  const [profileSection, setProfileSection] = useState<ProfileSection>(() => resolveProfileSection(window.location.hash))
  const [ownerRoute, setOwnerRoute] = useState<OwnerRoute | null>(() => resolveOwnerRoute(window.location.hash))

  useEffect(() => {
    const normalizeRoute = () => {
      if (shouldBlockNavigation(window.location.hash)) return
      const hash = window.location.hash
      if (!hash || /^#\/owner\//.test(hash) || (!ownerSetupEnabled && /^#\/me(?:\/|$)/.test(hash))) {
        window.history.replaceState(null, "", buildRouteHash("profile", resolveProfileId(hash)))
      }
      setRoute(resolveRoute(window.location.hash, ownerSetupEnabled))
      setProfileId(resolveProfileId(window.location.hash))
      setProfileSection(resolveProfileSection(window.location.hash))
      setOwnerRoute(resolveOwnerRoute(window.location.hash))
    }

    normalizeRoute()
    window.addEventListener("hashchange", normalizeRoute)
    return () => window.removeEventListener("hashchange", normalizeRoute)
  }, [ownerSetupEnabled])

  const navigate = (nextRoute: AppRoute, section: ProfileSection = "food") => {
    window.location.hash = buildRouteHash(nextRoute, profileId, section)
  }

  return { route, profileId, profileSection, ownerRoute, navigate }
}
