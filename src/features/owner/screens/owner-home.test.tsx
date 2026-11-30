import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"

import { createLocalOwnerApi, type OwnerApi } from "../owner-api"
import { OwnerApiProvider } from "../owner-api-provider"
import { devAccounts } from "../owner-seed"
import { memoryStore } from "../owner-store"
import { OwnerArea } from "./owner-area"

const [alex, jordan] = devAccounts
let accountId = alex.id
let api: OwnerApi

function renderArea(hash = "#/me") {
  window.location.hash = hash
  return render(
    <OwnerApiProvider api={api} accountId={accountId} onAccountChange={(id) => { accountId = id }}>
      <OwnerArea language="en" />
    </OwnerApiProvider>,
  )
}

beforeEach(() => {
  accountId = alex.id
  api = createLocalOwnerApi(memoryStore(), () => accountId)
})

describe("owner home", () => {
  it("asks who will wear the band on first visit, and 'Me' goes straight to that profile", async () => {
    const user = userEvent.setup()
    renderArea()
    expect(await screen.findByRole("heading", { name: "Who will wear this band?" })).toBeInTheDocument()
    expect(screen.getByRole("radio", { name: /^Me/ })).toBeInTheDocument()
    expect(screen.getByRole("radio", { name: /Someone I look after/ })).toBeInTheDocument()

    await user.click(screen.getByRole("radio", { name: /^Me/ }))
    expect(screen.getByLabelText("Your full name")).toHaveValue("Alex Morgan")
    await user.click(screen.getByRole("button", { name: "Continue" }))

    expect(await screen.findByRole("heading", { level: 1, name: "Alex Morgan" })).toBeInTheDocument()
    expect(screen.queryByRole("heading", { name: "People" })).not.toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Manage someone else’s profile" })).toHaveAttribute("href", "#/me/people/new")
  })

  it("lists people once the account manages two or more", async () => {
    await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    await api.createPerson({ fullName: "Lina Morgan", relationship: "cared-for" })
    renderArea()
    const list = await screen.findByRole("list", { name: "People" })
    expect(within(list).getByRole("link", { name: /Sam Morgan/ })).toBeInTheDocument()
    expect(within(list).getByRole("link", { name: /Lina Morgan/ })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Add a person" })).toHaveAttribute("href", "#/me/people/new")
  })

  it("shows the role badge on people shared with a non-admin", async () => {
    const sam = await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    const lina = await api.createPerson({ fullName: "Lina Morgan", relationship: "cared-for" })
    const invite = await api.createInvite({ email: jordan.email, access: [{ personId: sam.id, role: "viewer" }, { personId: lina.id, role: "editor" }] })
    accountId = jordan.id
    await api.acceptInvite(invite.id)
    renderArea()
    const list = await screen.findByRole("list", { name: "People" })
    expect(within(list).getByRole("link", { name: /Sam Morgan/ })).toHaveTextContent("Viewer")
    expect(within(list).getByRole("link", { name: /Lina Morgan/ })).toHaveTextContent("Editor")
  })

  it("still offers 'Me' to an account that only co-manages someone else's own profile", async () => {
    const alexSelf = await api.createPerson({ fullName: "Alex Morgan", relationship: "self" })
    const invite = await api.createInvite({ email: jordan.email, access: [{ personId: alexSelf.id, role: "admin" }] })
    accountId = jordan.id
    await api.acceptInvite(invite.id)
    renderArea("#/me/people/new")
    expect(await screen.findByRole("radio", { name: /^Me/ })).toBeInTheDocument()
  })

  it("does not offer 'Me' again once the account has its own profile", async () => {
    await api.createPerson({ fullName: "Alex Morgan", relationship: "self" })
    renderArea("#/me/people/new")
    expect(await screen.findByLabelText("Their full name")).toBeInTheDocument()
    expect(screen.queryByRole("radio", { name: /^Me/ })).not.toBeInTheDocument()
  })
})
