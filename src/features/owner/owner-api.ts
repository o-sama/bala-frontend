import { isMedicineClassId, isMedicineId } from "@/features/profile/medicine-catalogue"
import { emptyMedicineSelection, normalizeSelection } from "@/features/profile/medicine-selection"
import type { PublicProfile } from "@/features/profile/profile-data"
import { can, type Action } from "./permissions"
import { defaultVisibility, emptyProfileContent } from "./person-defaults"
import { toPublicProfile } from "./public-projection"
import { devAccounts, seedBands, type Account } from "./owner-seed"
import type { OwnerStore } from "./owner-store"
import type { Band, Invite, Member, OwnerProfileContent, Person, Relationship, Role, SectionId, Visibility } from "./owner-types"

/** `conflict`: the profile changed since it was loaded (maps to 409/412). `invalid`: bad input. */
export type OwnerErrorCode = "forbidden" | "notFound" | "lastAdmin" | "invalidCode" | "bandUnavailable" | "selfExists" | "invalid" | "conflict"

/** Errors carry a code the UI translates; the real API will return the same codes. */
export class OwnerApiError extends Error {
  readonly code: OwnerErrorCode

  constructor(code: OwnerErrorCode) {
    super(code)
    this.name = "OwnerApiError"
    this.code = code
  }
}

export type DetailsPatch = { fullName?: string; firstName?: string; dateOfBirth?: string | null }
export type SectionPatch = Partial<OwnerProfileContent> | Partial<Visibility> | DetailsPatch
export type BandLookup = { status: "unclaimed" } | { status: "active"; publicProfile: PublicProfile } | { status: "disabled" }

/** Shaped like the planned /v1/me/... and /v1/bands/... endpoints; screens depend only on this. */
export interface OwnerApi {
  currentAccount(): Promise<Account>
  listPeople(): Promise<Person[]>
  getPerson(id: string): Promise<Person>
  createPerson(input: { fullName: string; relationship: Relationship }): Promise<Person>
  updateSection(id: string, section: SectionId, patch: SectionPatch, expectedVersion: number): Promise<Person>
  deletePerson(id: string): Promise<void>
  getBand(bandId: string): Promise<BandLookup>
  listBands(personId: string): Promise<Band[]>
  claimBand(input: { bandId: string; code: string; personId: string }): Promise<Band>
  disableBand(bandId: string): Promise<void>
  listMembers(personId: string): Promise<Member[]>
  setRole(personId: string, accountId: string, role: Role): Promise<void>
  removeMember(personId: string, accountId: string): Promise<void>
  leave(personId: string): Promise<void>
  createInvite(input: { email: string; access: { personId: string; role: Role }[] }): Promise<Invite>
  listInvites(personId: string): Promise<Invite[]>
  revokeInvite(id: string): Promise<void>
  acceptInvite(id: string): Promise<void>
  /** For the invited account only: which profiles the invite covers, by name. */
  getInvite(id: string): Promise<InviteDetails>
}

export interface InviteDetails {
  id: string
  email: string
  people: { personId: string; name: string; role: Role }[]
}

type StoredPerson = Omit<Person, "myRole" | "isSelf"> & { selfAccountId?: string }
type Membership = { personId: string; accountId: string; role: Role }
type StoredBand = { id: string; code: string; status: "unclaimed" | "active" | "disabled"; personId?: string; claimedAt?: string }
type StoredInvite = Invite & { invitedBy: string }

const maxCustomMedicineLength = 80

const contentSections: SectionId[] = ["foods", "strict-needs", "sensitivities", "medicines", "emergency"]

export function createLocalOwnerApi(store: OwnerStore, getAccountId: () => string, now: () => Date = () => new Date()): OwnerApi {
  const personKey = (id: string) => `person:${id}`
  const memberKey = (personId: string, accountId: string) => `member:${personId}:${accountId}`
  const bandKey = (id: string) => `band:${id}`
  const inviteKey = (id: string) => `invite:${id}`

  async function ensureSeeded() {
    if (await store.get("meta:seeded")) return
    for (const band of seedBands) await store.put<StoredBand>(bandKey(band.id), { ...band, status: "unclaimed" })
    await store.put("meta:seeded", true)
  }

  function account(id: string): Account {
    return devAccounts.find((candidate) => candidate.id === id) ?? { id, name: id, email: "" }
  }

  async function membersOf(personId: string): Promise<Membership[]> {
    const keys = await store.keys(`member:${personId}:`)
    return (await Promise.all(keys.map((key) => store.get<Membership>(key)))).filter((member): member is Membership => Boolean(member))
  }

  /** Loads a person and the caller's role; unknown and inaccessible people are indistinguishable (notFound). */
  async function access(personId: string, action: Action) {
    const person = await store.get<StoredPerson>(personKey(personId))
    const membership = await store.get<Membership>(memberKey(personId, getAccountId()))
    if (!person || !membership) throw new OwnerApiError("notFound")
    if (!can(membership.role, action)) throw new OwnerApiError("forbidden")
    return { person, role: membership.role }
  }

  function withRole({ selfAccountId, ...person }: StoredPerson, role: Role): Person {
    // Profiles stored before medicine classes existed load with no medicines rather than failing.
    const profile = { ...person.profile, medicineAllergies: person.profile.medicineAllergies ?? emptyMedicineSelection() }
    return { ...person, profile, myRole: role, isSelf: selfAccountId !== undefined && selfAccountId === getAccountId() }
  }

  function localToday(): string {
    const today = now()
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`
  }

  async function assertNotLastAdmin(personId: string, accountId: string) {
    const admins = (await membersOf(personId)).filter((member) => member.role === "admin")
    if (admins.length === 1 && admins[0].accountId === accountId) throw new OwnerApiError("lastAdmin")
  }

  /** Invites are addressed by email: only the account with that email may read or accept one. */
  async function invitedTo(id: string): Promise<StoredInvite> {
    const invite = await store.get<StoredInvite>(inviteKey(id))
    if (!invite) throw new OwnerApiError("notFound")
    if (account(getAccountId()).email.toLowerCase() !== invite.email) throw new OwnerApiError("forbidden")
    return invite
  }

  function applyPatch(person: StoredPerson, section: SectionId, patch: SectionPatch): StoredPerson {
    if (section === "visibility") return { ...person, visibility: { ...person.visibility, ...(patch as Partial<Visibility>) } }
    if (section === "details") {
      const { dateOfBirth, fullName, firstName } = patch as DetailsPatch
      const next = { ...person, fullName: fullName?.trim() || person.fullName, firstName: firstName?.trim() || person.firstName }
      if (dateOfBirth === null) {
        // Removing the date also withdraws it from the band, so re-entering it later never republishes it silently.
        delete next.dateOfBirth
        next.visibility = { ...next.visibility, birthDisplay: "hidden" }
      } else if (dateOfBirth !== undefined) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) || dateOfBirth > localToday()) throw new OwnerApiError("invalid")
        next.dateOfBirth = dateOfBirth
      }
      return next
    }
    const content = patch as Partial<OwnerProfileContent>
    const medicines = content.medicineAllergies && validMedicines(content.medicineAllergies)
    return { ...person, profile: { ...person.profile, ...content, ...(medicines && { medicineAllergies: medicines }) } }
  }

  /** Mirrors server validation: custom names are 1–80 characters in their original language; selection is normalized. */
  function validMedicines(selection: OwnerProfileContent["medicineAllergies"]) {
    if (!selection.classIds.every(isMedicineClassId) || !selection.drugIds.every(isMedicineId)) throw new OwnerApiError("invalid")
    for (const entry of selection.custom) {
      const name = entry.name.values[entry.name.original]?.trim() ?? ""
      if (name.length < 1 || name.length > maxCustomMedicineLength) throw new OwnerApiError("invalid")
    }
    return normalizeSelection(selection)
  }

  return {
    async currentAccount() {
      return account(getAccountId())
    },

    async listPeople() {
      const keys = await store.keys("member:")
      const mine = (await Promise.all(keys.map((key) => store.get<Membership>(key))))
        .filter((member): member is Membership => member?.accountId === getAccountId())
      const people = await Promise.all(mine.map(async (member) => {
        const person = await store.get<StoredPerson>(personKey(member.personId))
        return person ? withRole(person, member.role) : undefined
      }))
      return people.filter((person): person is Person => Boolean(person))
    },

    async getPerson(id) {
      const { person, role } = await access(id, "view")
      return withRole(person, role)
    },

    async createPerson({ fullName, relationship }) {
      const name = fullName.trim()
      if (!name) throw new OwnerApiError("invalid")
      const accountId = getAccountId()
      if (relationship === "self") {
        const existing = await Promise.all((await store.keys("person:")).map((key) => store.get<StoredPerson>(key)))
        if (existing.some((person) => person?.selfAccountId === accountId)) throw new OwnerApiError("selfExists")
      }
      const person: StoredPerson = {
        id: crypto.randomUUID(),
        fullName: name,
        firstName: name.split(/\s+/)[0],
        relationship,
        selfAccountId: relationship === "self" ? accountId : undefined,
        profile: emptyProfileContent(),
        visibility: defaultVisibility(relationship),
        completedSections: [],
        updatedAt: now().toISOString(),
        version: 1,
      }
      await store.put(personKey(person.id), person)
      await store.put<Membership>(memberKey(person.id, accountId), { personId: person.id, accountId, role: "admin" })
      return withRole(person, "admin")
    },

    async updateSection(id, section, patch, expectedVersion) {
      const { person, role } = await access(id, section === "visibility" ? "editVisibility" : "editContent")
      if (person.version !== expectedVersion) throw new OwnerApiError("conflict")
      const patched = applyPatch(person, section, patch)
      const completed = contentSections.includes(section) && !patched.completedSections.includes(section)
        ? [...patched.completedSections, section]
        : patched.completedSections
      const next: StoredPerson = { ...patched, completedSections: completed, version: person.version + 1, updatedAt: now().toISOString() }
      await store.put(personKey(id), next)
      return withRole(next, role)
    },

    async deletePerson(id) {
      await access(id, "deletePerson")
      await ensureSeeded()
      for (const key of await store.keys("band:")) {
        const band = await store.get<StoredBand>(key)
        if (band?.personId === id && band.status === "active") await store.put<StoredBand>(key, { ...band, status: "disabled" })
      }
      for (const member of await membersOf(id)) await store.delete(memberKey(id, member.accountId))
      await store.delete(personKey(id))
    },

    async getBand(bandId) {
      await ensureSeeded()
      const band = await store.get<StoredBand>(bandKey(bandId))
      if (!band || band.status === "disabled") return { status: "disabled" }
      if (band.status === "unclaimed") return { status: "unclaimed" }
      const person = band.personId ? await store.get<StoredPerson>(personKey(band.personId)) : undefined
      if (!person) return { status: "disabled" }
      return { status: "active", publicProfile: toPublicProfile(withRole(person, "viewer"), now()) }
    },

    async listBands(personId) {
      await access(personId, "view")
      await ensureSeeded()
      const bands = await Promise.all((await store.keys("band:")).map((key) => store.get<StoredBand>(key)))
      return bands
        .filter((band): band is StoredBand => band?.personId === personId && band.status !== "unclaimed")
        .map((band) => ({ id: band.id, personId, status: band.status as Band["status"], claimedAt: band.claimedAt ?? "" }))
    },

    async claimBand({ bandId, code, personId }) {
      await access(personId, "manageBands")
      await ensureSeeded()
      const band = await store.get<StoredBand>(bandKey(bandId))
      // Disabled bands (e.g. after their profile was deleted) can be claimed again by an admin holding the code.
      if (!band || band.status === "active") throw new OwnerApiError("bandUnavailable")
      if (band.code !== code.trim()) throw new OwnerApiError("invalidCode")
      const claimed: StoredBand = { ...band, status: "active", personId, claimedAt: now().toISOString() }
      await store.put(bandKey(bandId), claimed)
      return { id: bandId, personId, status: "active", claimedAt: claimed.claimedAt ?? "" }
    },

    async disableBand(bandId) {
      await ensureSeeded()
      const band = await store.get<StoredBand>(bandKey(bandId))
      if (!band?.personId || band.status !== "active") throw new OwnerApiError("notFound")
      await access(band.personId, "manageBands")
      await store.put<StoredBand>(bandKey(bandId), { ...band, status: "disabled" })
    },

    async listMembers(personId) {
      const { role } = await access(personId, "view")
      const showEmails = can(role, "manageSharing")
      return (await membersOf(personId)).map((member) => {
        const details = account(member.accountId)
        return { accountId: member.accountId, name: details.name, email: showEmails ? details.email : "", role: member.role }
      })
    },

    async setRole(personId, accountId, role) {
      await access(personId, "manageSharing")
      const member = await store.get<Membership>(memberKey(personId, accountId))
      if (!member) throw new OwnerApiError("notFound")
      if (member.role === "admin" && role !== "admin") await assertNotLastAdmin(personId, accountId)
      await store.put<Membership>(memberKey(personId, accountId), { ...member, role })
    },

    async removeMember(personId, accountId) {
      await access(personId, "manageSharing")
      await assertNotLastAdmin(personId, accountId)
      await store.delete(memberKey(personId, accountId))
    },

    async leave(personId) {
      await access(personId, "view")
      await assertNotLastAdmin(personId, getAccountId())
      await store.delete(memberKey(personId, getAccountId()))
    },

    async createInvite({ email, access: grants }) {
      const normalized = email.trim().toLowerCase()
      if (!/^\S+@\S+\.\S+$/.test(normalized) || grants.length === 0) throw new OwnerApiError("invalid")
      for (const grant of grants) await access(grant.personId, "manageSharing")
      const invite: StoredInvite = { id: crypto.randomUUID(), email: normalized, access: grants, status: "pending", invitedBy: getAccountId() }
      await store.put(inviteKey(invite.id), invite)
      return { id: invite.id, email: invite.email, access: invite.access, status: invite.status }
    },

    async listInvites(personId) {
      const { role } = await access(personId, "view")
      if (!can(role, "manageSharing")) return []
      const invites = await Promise.all((await store.keys("invite:")).map((key) => store.get<StoredInvite>(key)))
      return invites
        .filter((invite): invite is StoredInvite => Boolean(invite?.access.some((grant) => grant.personId === personId)))
        .map(({ id, email, access: grants, status }) => ({ id, email, access: grants, status }))
    },

    async revokeInvite(id) {
      const invite = await store.get<StoredInvite>(inviteKey(id))
      if (!invite) throw new OwnerApiError("notFound")
      for (const grant of invite.access) await access(grant.personId, "manageSharing")
      await store.delete(inviteKey(id))
    },

    async getInvite(id) {
      const invite = await invitedTo(id)
      const people = await Promise.all(invite.access.map(async (grant) => {
        const person = await store.get<StoredPerson>(personKey(grant.personId))
        return person ? { personId: grant.personId, name: person.fullName, role: grant.role } : undefined
      }))
      return { id: invite.id, email: invite.email, people: people.filter((entry): entry is InviteDetails["people"][number] => Boolean(entry)) }
    },

    async acceptInvite(id) {
      const invite = await invitedTo(id)
      const accountId = getAccountId()
      for (const grant of invite.access) {
        // Existing memberships keep their role; role changes go through setRole.
        const existing = await store.get<Membership>(memberKey(grant.personId, accountId))
        const personExists = await store.get<StoredPerson>(personKey(grant.personId))
        if (!existing && personExists) await store.put<Membership>(memberKey(grant.personId, accountId), { personId: grant.personId, accountId, role: grant.role })
      }
      await store.delete(inviteKey(id))
    },
  }
}
