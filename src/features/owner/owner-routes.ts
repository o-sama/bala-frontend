import type { SectionId } from "./owner-types"

const sections: SectionId[] = ["details", "foods", "strict-needs", "sensitivities", "medicines", "emergency", "visibility"]

export type OwnerRoute =
  | { name: "me" }
  | { name: "addPerson" }
  | { name: "person"; personId: string }
  | { name: "section"; personId: string; section: SectionId }
  | { name: "preview"; personId: string }
  | { name: "claimWithCode"; personId?: string; replaceBandId?: string }
  | { name: "invite" }
  | { name: "acceptInvite"; token: string }
  | { name: "band"; bandId: string }
  | { name: "bandClaim"; bandId: string; code?: string }

const segment = (value: string) => encodeURIComponent(value)

/** Parses owner-area (#/me/...) and band (#/b/...) hashes; null for anything else. */
export function resolveOwnerRoute(hash: string): OwnerRoute | null {
  const [path, query = ""] = hash.replace(/^#/, "").split("?")
  const parts = path.split("/").filter(Boolean).map(decodeURIComponent)

  if (parts[0] === "b" && parts[1]) {
    if (parts.length === 2) return { name: "band", bandId: parts[1] }
    if (parts.length === 3 && parts[2] === "claim") {
      const code = new URLSearchParams(query).get("code") ?? undefined
      return code ? { name: "bandClaim", bandId: parts[1], code } : { name: "bandClaim", bandId: parts[1] }
    }
    return null
  }
  if (parts[0] !== "me") return null
  if (parts.length === 1) return { name: "me" }
  if (parts[1] === "people" && parts[2] === "new" && parts.length === 3) return { name: "addPerson" }
  if (parts[1] === "people" && parts[2]) {
    if (parts.length === 3) return { name: "person", personId: parts[2] }
    if (parts.length === 4 && parts[3] === "preview") return { name: "preview", personId: parts[2] }
    const section = sections.find((candidate) => candidate === parts[3])
    if (parts.length === 4 && section) return { name: "section", personId: parts[2], section }
    return null
  }
  if (parts.length === 3 && parts[1] === "bands" && parts[2] === "claim") {
    const params = new URLSearchParams(query)
    const personId = params.get("person") ?? undefined
    const replaceBandId = params.get("replace") ?? undefined
    return { name: "claimWithCode", ...(personId ? { personId } : {}), ...(replaceBandId ? { replaceBandId } : {}) }
  }
  if (parts.length === 3 && parts[1] === "sharing" && parts[2] === "invite") return { name: "invite" }
  if (parts.length === 3 && parts[1] === "invites") return { name: "acceptInvite", token: parts[2] }
  return null
}

export function buildOwnerHash(route: OwnerRoute): string {
  switch (route.name) {
    case "me": return "#/me"
    case "addPerson": return "#/me/people/new"
    case "person": return `#/me/people/${segment(route.personId)}`
    case "section": return `#/me/people/${segment(route.personId)}/${route.section}`
    case "preview": return `#/me/people/${segment(route.personId)}/preview`
    case "claimWithCode": {
      const params = new URLSearchParams()
      if (route.personId) params.set("person", route.personId)
      if (route.replaceBandId) params.set("replace", route.replaceBandId)
      const query = params.toString()
      return `#/me/bands/claim${query ? `?${query}` : ""}`
    }
    case "invite": return "#/me/sharing/invite"
    case "acceptInvite": return `#/me/invites/${segment(route.token)}`
    case "band": return `#/b/${segment(route.bandId)}`
    case "bandClaim": return `#/b/${segment(route.bandId)}/claim${route.code ? `?code=${encodeURIComponent(route.code)}` : ""}`
  }
}
