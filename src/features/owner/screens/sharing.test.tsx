import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"

import { createLocalOwnerApi, type OwnerApi } from "../owner-api"
import { OwnerApiProvider } from "../owner-api-provider"
import { buildOwnerHash } from "../owner-routes"
import { devAccounts } from "../owner-seed"
import { memoryStore } from "../owner-store"
import type { Person } from "../owner-types"
import { OwnerArea } from "./owner-area"

const [alex, jordan, rosa] = devAccounts
let accountId = alex.id
let api: OwnerApi
let sam: Person
let lina: Person

function renderArea(hash: string) {
  window.location.hash = hash
  return render(<OwnerApiProvider api={api} accountId={accountId}><OwnerArea language="en" /></OwnerApiProvider>)
}

async function share(person: Person, account: (typeof devAccounts)[number], role: "viewer" | "editor" | "admin") {
  const invite = await api.createInvite({ email: account.email, access: [{ personId: person.id, role }] })
  const previous = accountId
  accountId = account.id
  await api.acceptInvite(invite.id)
  accountId = previous
}

beforeEach(async () => {
  accountId = alex.id
  api = createLocalOwnerApi(memoryStore(), () => accountId)
  sam = await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
  lina = await api.createPerson({ fullName: "Lina Morgan", relationship: "cared-for" })
})

const sharingCard = async () => within(await screen.findByRole("region", { name: "Shared with" }))

describe("sharing", () => {
  it("gives admins role controls for others but explains why the only admin has none", async () => {
    await share(sam, jordan, "viewer")
    renderArea(buildOwnerHash({ name: "person", personId: sam.id }))
    const card = await sharingCard()
    expect(await card.findByRole("combobox", { name: "Role: Jordan Morgan" })).toHaveTextContent("Viewer")
    expect(card.queryByRole("combobox", { name: "Role: Alex Morgan" })).not.toBeInTheDocument()
    expect(card.getByText("Every profile needs at least one admin. Make someone else an admin first.")).toBeInTheDocument()
    expect(card.getByText(jordan.email)).toBeInTheDocument()
    expect(card.getByRole("link", { name: "Invite someone" })).toHaveAttribute("href", "#/me/sharing/invite")
  })

  it("does not explain the admin rule when nobody else shares the profile", async () => {
    renderArea(buildOwnerHash({ name: "person", personId: sam.id }))
    const card = await sharingCard()
    expect(await card.findByText("Alex Morgan")).toBeInTheDocument()
    expect(card.queryByText(/needs at least one admin/)).not.toBeInTheDocument()
  })

  it("creates an invite for the chosen people with viewer as the default role", async () => {
    const user = userEvent.setup()
    renderArea("#/me/sharing/invite")
    await user.type(await screen.findByLabelText("Their email"), rosa.email)
    await user.click(screen.getByRole("checkbox", { name: "Everyone" }))
    expect(screen.getByRole("checkbox", { name: "Sam Morgan" })).toBeChecked()
    expect(screen.getByRole("checkbox", { name: "Lina Morgan" })).toBeChecked()
    await user.click(screen.getByRole("checkbox", { name: "Lina Morgan" }))
    await user.click(screen.getByRole("button", { name: "Create invite" }))
    expect(await screen.findByText(/Invite created/)).toBeInTheDocument()

    const invites = await api.listInvites(sam.id)
    expect(invites).toEqual([expect.objectContaining({ email: rosa.email, access: [{ personId: sam.id, role: "viewer" }] })])
    expect(await api.listInvites(lina.id)).toEqual([])
    expect((screen.getByLabelText("Invite link") as HTMLInputElement).value).toContain(`#/me/invites/${invites[0].id}`)
  })

  it("lists only people the inviter administers", async () => {
    accountId = jordan.id
    const jordansOwn = await api.createPerson({ fullName: "Kai Morgan", relationship: "cared-for" })
    accountId = alex.id
    await share(sam, jordan, "viewer")
    accountId = jordan.id
    renderArea("#/me/sharing/invite")
    expect(await screen.findByRole("checkbox", { name: jordansOwn.fullName })).toBeInTheDocument()
    expect(screen.queryByRole("checkbox", { name: "Sam Morgan" })).not.toBeInTheDocument()
  })

  it("grants access when the invited account accepts", async () => {
    const user = userEvent.setup()
    const invite = await api.createInvite({ email: rosa.email, access: [{ personId: sam.id, role: "editor" }] })
    accountId = rosa.id
    renderArea(buildOwnerHash({ name: "acceptInvite", token: invite.id }))
    expect(await screen.findByText("Sam Morgan")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Accept invite" }))
    await waitFor(async () => expect((await api.listPeople()).map((person) => [person.fullName, person.myRole])).toEqual([["Sam Morgan", "editor"]]))
  })

  it("lets a non-admin leave, without showing anyone's email", async () => {
    const user = userEvent.setup()
    await share(sam, jordan, "viewer")
    accountId = jordan.id
    renderArea(buildOwnerHash({ name: "person", personId: sam.id }))
    const card = await sharingCard()
    expect(card.queryByText(alex.email)).not.toBeInTheDocument()
    await user.click(card.getByRole("button", { name: "Leave" }))
    await user.click(within(await screen.findByRole("alertdialog", { name: "Stop managing Sam Morgan’s profile?" })).getByRole("button", { name: "Leave" }))
    await waitFor(async () => expect(await api.listPeople()).toEqual([]))
  })
})
