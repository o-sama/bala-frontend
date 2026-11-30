import { act, render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { beforeEach, describe, expect, it } from "vitest"

import { createLocalOwnerApi, type OwnerApi } from "../owner-api"
import { OwnerApiProvider } from "../owner-api-provider"
import { devAccounts } from "../owner-seed"
import { memoryStore } from "../owner-store"
import { checklistSections } from "../owner-types"
import { OwnerArea } from "./owner-area"
import { SectionEditor } from "./section-editor"

const [alex, jordan] = devAccounts
let accountId = alex.id
let api: OwnerApi

function renderArea(hash: string) {
  window.location.hash = hash
  return render(
    <OwnerApiProvider api={api} accountId={accountId}>
      <OwnerArea language="en" />
    </OwnerApiProvider>,
  )
}

beforeEach(() => {
  accountId = alex.id
  api = createLocalOwnerApi(memoryStore(), () => accountId)
})

describe("profile page", () => {
  it("shows the sections in order with the getting-started checklist", async () => {
    const sam = await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    renderArea(`#/me/people/${sam.id}`)
    await screen.findByRole("heading", { level: 1, name: "Sam Morgan" })
    const headings = screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)
    expect(headings).toEqual([
      "Getting started", "Personal details", "Food allergies", "Celiac and strict needs", "Sensitivities",
      "Medicine allergies", "Emergency information", "What’s public", "Bands", "Shared with",
    ])
    expect(screen.getByText("0 of 5 done")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: /Edit.*Food allergies|Add.*Food allergies/ })).toHaveAttribute("href", `#/me/people/${sam.id}/foods`)
  })

  it("hides the checklist once all five sections are saved", async () => {
    let sam = await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    for (const section of checklistSections) sam = await api.updateSection(sam.id, section, {}, sam.version)
    renderArea(`#/me/people/${sam.id}`)
    await screen.findByRole("heading", { level: 1, name: "Sam Morgan" })
    expect(screen.queryByRole("heading", { name: "Getting started" })).not.toBeInTheDocument()
  })

  it("gives viewers no edit controls, no checklist and no delete", async () => {
    const sam = await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    const invite = await api.createInvite({ email: jordan.email, access: [{ personId: sam.id, role: "viewer" }] })
    accountId = jordan.id
    await api.acceptInvite(invite.id)
    renderArea(`#/me/people/${sam.id}`)
    await screen.findByRole("heading", { level: 1, name: "Sam Morgan" })
    expect(screen.queryByRole("link", { name: /^(Edit|Add)/ })).not.toBeInTheDocument()
    expect(screen.queryByRole("heading", { name: "Getting started" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Delete profile" })).not.toBeInTheDocument()
  })

  it("lets an admin delete a profile after confirming", async () => {
    const user = userEvent.setup()
    const sam = await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    await api.createPerson({ fullName: "Lina Morgan", relationship: "cared-for" })
    renderArea(`#/me/people/${sam.id}`)
    await user.click(await screen.findByRole("button", { name: "Delete profile" }))
    const dialog = await screen.findByRole("alertdialog", { name: "Delete Sam Morgan’s profile?" })
    await user.click(within(dialog).getByRole("button", { name: "Delete profile" }))
    await waitFor(() => expect(window.location.hash).toBe("#/me"))
    expect(await api.listPeople()).toHaveLength(1)
  })
})

function DirtyEditor() {
  const [value, setValue] = useState("")
  return (
    <SectionEditor personId="p1" title="Food allergies" language="en" canEdit dirty={value !== ""} onSave={async () => {}}>
      <label>Field<input value={value} onChange={(event) => setValue(event.target.value)} /></label>
    </SectionEditor>
  )
}

describe("unsaved changes", () => {
  it("asks before leaving a dirty editor and stays on Keep editing", async () => {
    const user = userEvent.setup()
    window.location.hash = "#/me/people/p1/foods"
    render(<OwnerApiProvider api={api} accountId={accountId}><DirtyEditor /></OwnerApiProvider>)
    await user.type(screen.getByLabelText("Field"), "x")

    act(() => { window.location.hash = "#/me" })
    const dialog = await screen.findByRole("alertdialog", { name: "Discard unsaved changes?" })
    expect(window.location.hash).toBe("#/me/people/p1/foods")
    await user.click(within(dialog).getByRole("button", { name: "Keep editing" }))
    expect(window.location.hash).toBe("#/me/people/p1/foods")
    expect(screen.getByLabelText("Field")).toHaveValue("x")

    act(() => { window.location.hash = "#/me" })
    await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Discard changes" }))
    await waitFor(() => expect(window.location.hash).toBe("#/me"))
  })
})
