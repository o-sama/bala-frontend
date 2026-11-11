import { describe, expect, it } from "vitest"
import { buildRouteHash, resolveProfileId, resolveRoute } from "@/app/use-hash-route"

describe("review navigation", () => {
  it("keeps places and reviews scoped to the active profile", () => {
    expect(buildRouteHash("places", "talia")).toBe("#/p/talia/places")
    expect(buildRouteHash("reviews", "talia")).toBe("#/p/talia/reviews")
    expect(resolveRoute("#/p/talia/places", false)).toBe("places")
    expect(resolveRoute("#/p/talia/reviews", false)).toBe("reviews")
    expect(resolveProfileId("#/p/talia/reviews")).toBe("talia")
    expect(resolveRoute("#/p/places", false)).toBe("profile")
  })
})
