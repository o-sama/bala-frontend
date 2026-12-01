import { beforeEach, describe, expect, it } from "vitest"

import { createLocalOwnerApi, OwnerApiError, type OwnerApi, type OwnerErrorCode } from "./owner-api"
import { devAccounts, seedBands } from "./owner-seed"
import { memoryStore } from "./owner-store"

const [admin, coParent, grandparent] = devAccounts

async function expectError(promise: Promise<unknown>, code: OwnerErrorCode) {
  await expect(promise).rejects.toBeInstanceOf(OwnerApiError)
  await expect(promise).rejects.toMatchObject({ code })
}

let accountId: string
let api: OwnerApi

beforeEach(() => {
  accountId = admin.id
  api = createLocalOwnerApi(memoryStore(), () => accountId, () => new Date(2026, 10, 30))
})

function as(account: { id: string }) {
  accountId = account.id
}

async function inviteAndAccept(personId: string, account: (typeof devAccounts)[number], role: "viewer" | "editor" | "admin") {
  const invite = await api.createInvite({ email: account.email, access: [{ personId, role }] })
  as(account)
  await api.acceptInvite(invite.id)
  as(admin)
}

describe("people", () => {
  it("makes the creator an admin and allows only one 'Me' per account", async () => {
    const me = await api.createPerson({ fullName: "Alex Morgan", relationship: "self" })
    expect(me.myRole).toBe("admin")
    expect(me.firstName).toBe("Alex")
    expect(me.visibility.nameDisplay).toBe("full")
    await expectError(api.createPerson({ fullName: "Alex Again", relationship: "self" }), "selfExists")
    await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    expect((await api.listPeople()).map((person) => person.firstName).sort()).toEqual(["Alex", "Sam"])
  })

  it("hides people the account has no access to", async () => {
    const sam = await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    as(coParent)
    expect(await api.listPeople()).toEqual([])
    await expectError(api.getPerson(sam.id), "notFound")
  })
})

describe("saving sections", () => {
  it("marks sections complete, bumps the version and rejects stale writes", async () => {
    const sam = await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    const saved = await api.updateSection(sam.id, "foods", { selectedFoodIds: ["peanut"] }, sam.version)
    expect(saved.profile.selectedFoodIds).toEqual(["peanut"])
    expect(saved.completedSections).toContain("foods")
    expect(saved.version).toBe(sam.version + 1)
    await expectError(api.updateSection(sam.id, "foods", { selectedFoodIds: [] }, sam.version), "conflict")
  })

  it("stores medicines normalized and rejects custom names outside 1–80 characters", async () => {
    const sam = await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    const saved = await api.updateSection(sam.id, "medicines", {
      medicineAllergies: { classIds: ["penicillins"], drugIds: ["amoxicillin"], custom: [], details: { amoxicillin: { notes: { original: "en", values: { en: "x" } } } } },
    }, sam.version)
    expect(saved.profile.medicineAllergies).toEqual({ classIds: ["penicillins"], drugIds: [], custom: [], details: {} })
    const tooLong = { original: "en" as const, values: { en: "x".repeat(81) } }
    await expectError(api.updateSection(sam.id, "medicines", { medicineAllergies: { classIds: [], drugIds: [], custom: [{ id: "c1", name: tooLong }], details: {} } }, saved.version), "invalid")
    const blank = { original: "en" as const, values: { en: "  " } }
    await expectError(api.updateSection(sam.id, "medicines", { medicineAllergies: { classIds: [], drugIds: [], custom: [{ id: "c1", name: blank }], details: {} } }, saved.version), "invalid")
  })

  it("rejects medicine ids the catalogue does not know", async () => {
    const sam = await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    await expectError(api.updateSection(sam.id, "medicines", { medicineAllergies: { classIds: ["retired" as never], drugIds: [], custom: [], details: {} } }, sam.version), "invalid")
  })

  it("loads a person stored before medicine classes with no medicines instead of failing", async () => {
    const store = memoryStore()
    const local = createLocalOwnerApi(store, () => accountId, () => new Date(2026, 10, 30))
    const sam = await local.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    const stored = await store.get<{ profile: Record<string, unknown> }>(`person:${sam.id}`)
    const oldProfile = Object.fromEntries(Object.entries(stored!.profile).filter(([key]) => key !== "medicineAllergies"))
    await store.put(`person:${sam.id}`, { ...stored, profile: { ...oldProfile, medicineAllergyIds: ["penicillin"] } })
    expect((await local.getPerson(sam.id)).profile.medicineAllergies).toEqual({ classIds: [], drugIds: [], custom: [], details: {} })
  })

  it("clears the date of birth when the details patch sends null", async () => {
    const sam = await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    const withDate = await api.updateSection(sam.id, "details", { dateOfBirth: "2018-06-15" }, sam.version)
    expect(withDate.dateOfBirth).toBe("2018-06-15")
    const cleared = await api.updateSection(sam.id, "details", { dateOfBirth: null }, withDate.version)
    expect(cleared.dateOfBirth).toBeUndefined()
  })

  it("lets editors change visibility but stops viewers from editing anything", async () => {
    const sam = await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    await inviteAndAccept(sam.id, coParent, "editor")
    await inviteAndAccept(sam.id, grandparent, "viewer")

    as(coParent)
    const asEditor = await api.updateSection(sam.id, "visibility", { birthDisplay: "age" }, sam.version)
    expect(asEditor.visibility.birthDisplay).toBe("age")

    as(grandparent)
    await expectError(api.updateSection(sam.id, "foods", { selectedFoodIds: ["peanut"] }, asEditor.version), "forbidden")
    await expectError(api.updateSection(sam.id, "visibility", { nameDisplay: "full" }, asEditor.version), "forbidden")
  })
})

describe("bands", () => {
  it("claims an unclaimed band with its code and serves the public profile", async () => {
    const sam = await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    const [band] = seedBands
    expect(await api.getBand(band.id)).toEqual({ status: "unclaimed" })
    await expectError(api.claimBand({ bandId: band.id, code: "WRONG-CODE", personId: sam.id }), "invalidCode")

    const claimed = await api.claimBand({ bandId: band.id, code: band.code, personId: sam.id })
    expect(claimed).toMatchObject({ id: band.id, personId: sam.id, status: "active" })
    const resolved = await api.getBand(band.id)
    expect(resolved.status).toBe("active")
    if (resolved.status === "active") expect(resolved.publicProfile.fullName).toBe("Sam")
    await expectError(api.claimBand({ bandId: band.id, code: band.code, personId: sam.id }), "bandUnavailable")
  })

  it("treats unknown and disabled bands as disabled, and disables bands when a person is deleted", async () => {
    expect(await api.getBand("no-such-band")).toEqual({ status: "disabled" })
    const sam = await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    const [first, second] = seedBands
    await api.claimBand({ bandId: first.id, code: first.code, personId: sam.id })
    await api.claimBand({ bandId: second.id, code: second.code, personId: sam.id })
    await api.disableBand(first.id)
    expect(await api.getBand(first.id)).toEqual({ status: "disabled" })
    await api.deletePerson(sam.id)
    expect(await api.getBand(second.id)).toEqual({ status: "disabled" })
  })

  it("allows only admins to claim bands", async () => {
    const sam = await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    await inviteAndAccept(sam.id, coParent, "editor")
    as(coParent)
    const [band] = seedBands
    await expectError(api.claimBand({ bandId: band.id, code: band.code, personId: sam.id }), "forbidden")
  })
})

describe("sharing", () => {
  it("never leaves a person without an admin", async () => {
    const sam = await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    await expectError(api.setRole(sam.id, admin.id, "viewer"), "lastAdmin")
    await expectError(api.removeMember(sam.id, admin.id), "lastAdmin")
    await expectError(api.leave(sam.id), "lastAdmin")
  })

  it("lets non-admins leave", async () => {
    const sam = await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    await inviteAndAccept(sam.id, coParent, "viewer")
    as(coParent)
    await api.leave(sam.id)
    expect(await api.listPeople()).toEqual([])
  })

  it("grants only the invited people and keeps existing roles", async () => {
    const sam = await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    const lina = await api.createPerson({ fullName: "Lina Morgan", relationship: "cared-for" })
    await inviteAndAccept(sam.id, coParent, "editor")

    const invite = await api.createInvite({ email: coParent.email, access: [{ personId: sam.id, role: "viewer" }, { personId: lina.id, role: "viewer" }] })
    as(coParent)
    await api.acceptInvite(invite.id)
    const people = await api.listPeople()
    expect(people.find((person) => person.id === sam.id)?.myRole).toBe("editor")
    expect(people.find((person) => person.id === lina.id)?.myRole).toBe("viewer")
  })

  it("shows an invite's profile names to the invited account only", async () => {
    const sam = await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    const invite = await api.createInvite({ email: coParent.email, access: [{ personId: sam.id, role: "viewer" }] })
    as(coParent)
    expect(await api.getInvite(invite.id)).toEqual({ id: invite.id, email: coParent.email, people: [{ personId: sam.id, name: "Sam Morgan", role: "viewer" }] })
    as(grandparent)
    await expectError(api.getInvite(invite.id), "forbidden")
  })

  it("only accepts an invite for the invited email", async () => {
    const sam = await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    const invite = await api.createInvite({ email: coParent.email, access: [{ personId: sam.id, role: "viewer" }] })
    as(grandparent)
    await expectError(api.acceptInvite(invite.id), "forbidden")
  })

  it("shows member emails to admins only", async () => {
    const sam = await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    await inviteAndAccept(sam.id, coParent, "viewer")
    expect((await api.listMembers(sam.id)).find((member) => member.accountId === coParent.id)?.email).toBe(coParent.email)
    as(coParent)
    const members = await api.listMembers(sam.id)
    expect(members.every((member) => member.email === "")).toBe(true)
    expect(members.map((member) => member.role).sort()).toEqual(["admin", "viewer"])
  })
})

describe("review fixes", () => {
  it("hides birth details again when the date of birth is removed", async () => {
    let sam = await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    sam = await api.updateSection(sam.id, "details", { dateOfBirth: "2018-06-15" }, sam.version)
    sam = await api.updateSection(sam.id, "visibility", { birthDisplay: "date" }, sam.version)
    sam = await api.updateSection(sam.id, "details", { dateOfBirth: null }, sam.version)
    expect(sam.visibility.birthDisplay).toBe("hidden")
    sam = await api.updateSection(sam.id, "details", { dateOfBirth: "2018-06-15" }, sam.version)
    expect(sam.visibility.birthDisplay).toBe("hidden")
  })

  it("rejects a date of birth in the future", async () => {
    const sam = await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    await expectError(api.updateSection(sam.id, "details", { dateOfBirth: "2026-12-01" }, sam.version), "invalid")
  })

  it("reports a stale write as a conflict, distinct from invalid input", async () => {
    const sam = await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    await api.updateSection(sam.id, "foods", { selectedFoodIds: ["peanut"] }, sam.version)
    await expectError(api.updateSection(sam.id, "foods", { selectedFoodIds: [] }, sam.version), "conflict")
    await expectError(api.createInvite({ email: "not-an-email", access: [{ personId: sam.id, role: "viewer" }] }), "invalid")
  })

  it("marks only the caller's own 'Me' profile as self", async () => {
    const me = await api.createPerson({ fullName: "Alex Morgan", relationship: "self" })
    expect(me.isSelf).toBe(true)
    await inviteAndAccept(me.id, coParent, "admin")
    as(coParent)
    expect((await api.getPerson(me.id)).isSelf).toBe(false)
    const jordanSelf = await api.createPerson({ fullName: "Jordan Morgan", relationship: "self" })
    expect(jordanSelf.isSelf).toBe(true)
  })

  it("lets an admin claim a disabled band again with its code", async () => {
    const sam = await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    const lina = await api.createPerson({ fullName: "Lina Morgan", relationship: "cared-for" })
    const [band] = seedBands
    await api.claimBand({ bandId: band.id, code: band.code, personId: sam.id })
    await api.deletePerson(sam.id)
    expect(await api.getBand(band.id)).toEqual({ status: "disabled" })
    await expectError(api.claimBand({ bandId: band.id, code: "WRONG", personId: lina.id }), "invalidCode")
    await api.claimBand({ bandId: band.id, code: band.code, personId: lina.id })
    expect((await api.getBand(band.id)).status).toBe("active")
  })

  it("keeps an existing admin's role when they accept a viewer invite", async () => {
    const sam = await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    await inviteAndAccept(sam.id, coParent, "admin")
    await inviteAndAccept(sam.id, coParent, "viewer")
    as(coParent)
    expect((await api.getPerson(sam.id)).myRole).toBe("admin")
  })
})
