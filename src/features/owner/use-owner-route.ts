import { useEffect, useState } from "react"

import { buildOwnerHash, resolveOwnerRoute, type OwnerRoute } from "./owner-routes"

/** The current owner/band route, kept in sync with the URL hash. */
export function useOwnerRoute(): OwnerRoute | null {
  const [route, setRoute] = useState(() => resolveOwnerRoute(window.location.hash))
  useEffect(() => {
    const update = () => setRoute(resolveOwnerRoute(window.location.hash))
    window.addEventListener("hashchange", update)
    return () => window.removeEventListener("hashchange", update)
  }, [])
  return route
}

export function goTo(route: OwnerRoute) {
  window.location.hash = buildOwnerHash(route)
}
