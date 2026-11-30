import { describe, expect, it } from "vitest"

import { buildRouteHash, resolveProfileId, resolveProfileSection, resolveRoute } from "@/app/use-hash-route"

describe("resolveRoute", () => {
  it("keeps the staff route publicly available", () => {
    expect(resolveRoute("#/p/alex-demo/staff", false)).toBe("staff")
    expect(resolveRoute("#/p/staff", false)).toBe("profile")
  })

  it("sends links to the removed owner prototype to the public profile", () => {
    expect(resolveRoute("#/owner/alex-demo", true)).toBe("profile")
    expect(resolveProfileId("#/owner/talia")).toBe("talia")
  })

  it("gates the owner area behind its feature flag but keeps band links public", () => {
    expect(resolveRoute("#/me", false)).toBe("profile")
    expect(resolveRoute("#/me", true)).toBe("owner")
    expect(resolveRoute("#/b/Kq7vN2xLp9TmRz4bWc8sJd", false)).toBe("band")
  })
})

describe("profile routes", () => {
  it("reads the profile id from visitor and staff URLs", () => {
    expect(resolveProfileId("#/p/talia")).toBe("talia")
    expect(resolveProfileId("#/p/talia/staff")).toBe("talia")
  })

  it("keeps navigation scoped to the active profile", () => {
    expect(buildRouteHash("staff", "talia")).toBe("#/p/talia/staff/food")
    expect(buildRouteHash("staff", "alex-demo", "medicine")).toBe("#/p/alex-demo/staff/medicine")
    expect(buildRouteHash("profile", "talia")).toBe("#/p/talia")
    expect(buildRouteHash("profile", "alex-demo", "medicine")).toBe("#/p/alex-demo/medicine")
  })

  it("restores the selected profile section from visitor and staff URLs", () => {
    expect(resolveProfileSection("#/p/alex-demo/medicine")).toBe("medicine")
    expect(resolveProfileSection("#/p/alex-demo/staff/medicine")).toBe("medicine")
    expect(resolveProfileSection("#/p/alex-demo/staff")).toBe("food")
    expect(resolveProfileSection("#/p/medicine")).toBe("food")
  })
})
