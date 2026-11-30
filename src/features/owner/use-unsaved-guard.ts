import { useEffect, useRef, useState } from "react"

import { setNavigationBlocker, shouldBlockNavigation } from "@/app/navigation-guard"

/**
 * While `dirty`, leaving the current hash (links, back button, programmatic) is paused for
 * confirmation and closing the tab triggers the browser's own prompt.
 */
export function useUnsavedGuard(dirty: boolean) {
  const [homeHash] = useState(() => window.location.hash)
  const [pendingHash, setPendingHash] = useState<string | null>(null)
  const bypass = useRef(false)

  useEffect(() => {
    if (!dirty) return
    setNavigationBlocker((nextHash) => {
      if (bypass.current || nextHash === homeHash) return false
      window.history.replaceState(null, "", homeHash)
      setPendingHash(nextHash)
      return true
    })
    // Also guard on our own, in case no router consults the blocker first; whichever runs first restores the URL.
    const onHashChange = () => { shouldBlockNavigation(window.location.hash) }
    const beforeUnload = (event: BeforeUnloadEvent) => { event.preventDefault() }
    window.addEventListener("hashchange", onHashChange)
    window.addEventListener("beforeunload", beforeUnload)
    return () => {
      setNavigationBlocker(null)
      window.removeEventListener("hashchange", onHashChange)
      window.removeEventListener("beforeunload", beforeUnload)
    }
  }, [dirty, homeHash])

  return {
    confirmOpen: pendingHash !== null,
    /** Discard changes and continue to where the user was going. */
    confirm() {
      if (pendingHash === null) return
      bypass.current = true
      setPendingHash(null)
      window.location.hash = pendingHash
    },
    cancel() {
      setPendingHash(null)
    },
    /** Navigate without asking, e.g. after a successful save. */
    leave(hash: string) {
      bypass.current = true
      window.location.hash = hash
    },
  }
}
