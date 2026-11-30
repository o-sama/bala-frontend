import { useEffect, useState } from "react"

import { shouldBlockNavigation } from "@/app/navigation-guard"

import { buildOwnerHash, resolveOwnerRoute, type OwnerRoute } from "./owner-routes"

/** The current owner/band route, kept in sync with the URL hash. */
export function useOwnerRoute(): OwnerRoute | null {
  const [route, setRoute] = useState(() => resolveOwnerRoute(window.location.hash))
  useEffect(() => {
    const update = () => {
      if (shouldBlockNavigation(window.location.hash)) return
      setRoute(resolveOwnerRoute(window.location.hash))
    }
    window.addEventListener("hashchange", update)
    return () => window.removeEventListener("hashchange", update)
  }, [])
  return route
}

export function goTo(route: OwnerRoute) {
  window.location.hash = buildOwnerHash(route)
}
