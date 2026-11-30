/**
 * A single navigation blocker shared by every hash router in the app. Routers ask before acting on a
 * hashchange, so a dirty editor can restore its URL and confirm before anything unmounts.
 */
type Blocker = (nextHash: string) => boolean

let blocker: Blocker | null = null

export function setNavigationBlocker(next: Blocker | null) {
  blocker = next
}

/** True when the change to `nextHash` was blocked (the blocker has already restored the URL). */
export function shouldBlockNavigation(nextHash: string): boolean {
  return blocker ? blocker(nextHash) : false
}
