import { describe, expect, it } from "vitest"

import { buildOwnerHash, resolveOwnerRoute } from "./owner-routes"

describe("owner routes", () => {
  const hashes = [
    "#/me",
    "#/me/people/new",
    "#/me/people/p1",
    "#/me/people/p1/foods",
    "#/me/people/p1/details",
    "#/me/people/p1/preview",
    "#/me/bands/claim",
    "#/me/bands/claim?person=p1&replace=band1",
    "#/me/sharing/invite",
    "#/me/invites/tok1",
    "#/b/band1",
    "#/b/band1/claim",
    "#/b/band1/claim?code=BALA-7Q4K-M2PX",
  ]

  it.each(hashes)("round-trips %s", (hash) => {
    const route = resolveOwnerRoute(hash)
    expect(route).not.toBeNull()
    expect(buildOwnerHash(route!)).toBe(hash)
  })

  it("reads the activation code from a QR link", () => {
    expect(resolveOwnerRoute("#/b/abc/claim?code=XY12")).toEqual({ name: "bandClaim", bandId: "abc", code: "XY12" })
  })

  it("rejects unknown sections and paths", () => {
    expect(resolveOwnerRoute("#/me/people/p1/unknown")).toBeNull()
    expect(resolveOwnerRoute("#/p/alex-demo")).toBeNull()
  })
})
