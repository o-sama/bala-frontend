import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"

import { createLocalOwnerApi, type OwnerApi } from "../owner-api"
import { OwnerApiProvider } from "../owner-api-provider"
import { buildOwnerHash, resolveOwnerRoute } from "../owner-routes"
import { devAccounts, seedBands } from "../owner-seed"
import { memoryStore } from "../owner-store"
import { BandRoute } from "./band-route"
import { OwnerArea } from "./owner-area"

const [first, second] = seedBands
let api: OwnerApi

beforeEach(() => {
  api = createLocalOwnerApi(memoryStore(), () => devAccounts[0].id)
})

function renderBand(hash: string, claimEnabled = true) {
  window.location.hash = hash
  return render(<OwnerApiProvider api={api}><BandRoute language="en" claimEnabled={claimEnabled} /></OwnerApiProvider>)
}

function renderOwner(hash: string) {
  window.location.hash = hash
  return render(<OwnerApiProvider api={api}><OwnerArea language="en" /></OwnerApiProvider>)
}

describe("band link", () => {
  it("offers to claim an unclaimed band with only the activation code", async () => {
    renderBand(`#/b/${first.id}`)
    expect(await screen.findByRole("heading", { name: "Claim this band" })).toBeInTheDocument()
    expect(screen.getByLabelText("Activation code")).toHaveValue("")
    expect(screen.queryByLabelText("Band ID")).not.toBeInTheDocument()
  })

  it("pre-fills the code from the card's QR link", async () => {
    renderBand(`#/b/${first.id}/claim?code=${first.code}`)
    expect(await screen.findByLabelText("Activation code")).toHaveValue(first.code)
  })

  it("rejects a wrong code", async () => {
    const user = userEvent.setup()
    await api.createPerson({ fullName: "Alex Morgan", relationship: "self" })
    renderBand(`#/b/${first.id}`)
    await user.type(await screen.findByLabelText("Activation code"), "BALA-0000-0000")
    await user.click(screen.getByRole("button", { name: "Claim band" }))
    expect(await screen.findByText(/doesn’t match this band/)).toBeInTheDocument()
  })

  it("claims for the only person without asking, then the link shows their profile", async () => {
    const user = userEvent.setup()
    const alex = await api.createPerson({ fullName: "Alex Morgan", relationship: "self" })
    const view = renderBand(`#/b/${first.id}/claim?code=${first.code}`)
    expect(await screen.findByLabelText("Activation code")).toBeInTheDocument()
    expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Claim band" }))
    await waitFor(() => expect(window.location.hash).toBe(buildOwnerHash({ name: "person", personId: alex.id })))
    view.unmount()

    renderBand(`#/b/${first.id}`)
    expect(await screen.findByRole("heading", { level: 1, name: "Alex Morgan" })).toBeInTheDocument()
  })

  it("asks which person when the account manages several", async () => {
    const user = userEvent.setup()
    await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    const lina = await api.createPerson({ fullName: "Lina Morgan", relationship: "cared-for" })
    renderBand(`#/b/${first.id}/claim?code=${first.code}`)
    const chooser = await screen.findByRole("radiogroup", { name: "Who will wear this band?" })
    await user.click(within(chooser).getByRole("radio", { name: "Lina Morgan" }))
    await user.click(screen.getByRole("button", { name: "Claim band" }))
    await waitFor(() => expect(window.location.hash).toBe(buildOwnerHash({ name: "person", personId: lina.id })))
    expect((await api.listBands(lina.id)).map((band) => band.id)).toEqual([first.id])
  })

  it("asks for the code first, then who will wear it, when the account has no profiles yet", async () => {
    const user = userEvent.setup()
    renderBand(`#/b/${first.id}/claim?code=${first.code}`)
    await user.click(await screen.findByRole("button", { name: "Continue" }))
    await user.click(await screen.findByRole("radio", { name: /^Me/ }))
    await user.click(screen.getByRole("button", { name: "Continue" }))
    await waitFor(() => expect(window.location.hash).toMatch(/^#\/me\/people\//))
    const [person] = await api.listPeople()
    expect((await api.listBands(person.id)).map((band) => band.id)).toEqual([first.id])
  })

  it("explains a disabled or unknown band", async () => {
    renderBand("#/b/not-a-real-band")
    expect(await screen.findByRole("heading", { name: "This band isn’t active" })).toBeInTheDocument()
  })

  it("does not offer claiming while owner setup is unavailable", async () => {
    renderBand(`#/b/${first.id}`, false)
    expect(await screen.findByText("Band setup isn’t available yet.")).toBeInTheDocument()
    expect(screen.queryByLabelText("Activation code")).not.toBeInTheDocument()
  })
})

describe("bands on the profile page", () => {
  it("disables a band after confirmation", async () => {
    const user = userEvent.setup()
    const sam = await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    await api.claimBand({ bandId: first.id, code: first.code, personId: sam.id })
    renderOwner(buildOwnerHash({ name: "person", personId: sam.id }))
    await user.click(await screen.findByRole("button", { name: /^Disable/ }))
    await user.click(within(await screen.findByRole("alertdialog", { name: "Disable this band?" })).getByRole("button", { name: "Disable" }))
    await waitFor(async () => expect(await api.getBand(first.id)).toEqual({ status: "disabled" }))
  })

  it("replaces a band by claiming a new one with a code and disabling the old one", async () => {
    const user = userEvent.setup()
    const sam = await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    await api.claimBand({ bandId: first.id, code: first.code, personId: sam.id })
    renderOwner(buildOwnerHash({ name: "person", personId: sam.id }))
    await user.click(await screen.findByRole("link", { name: /^Replace/ }))
    expect(resolveOwnerRoute(window.location.hash)).toEqual({ name: "claimWithCode", personId: sam.id, replaceBandId: first.id })

    await user.type(await screen.findByLabelText("Band ID"), second.id)
    await user.type(screen.getByLabelText("Activation code"), second.code)
    await user.click(screen.getByRole("button", { name: "Claim band" }))
    await waitFor(() => expect(window.location.hash).toBe(buildOwnerHash({ name: "person", personId: sam.id })))
    expect(await api.getBand(first.id)).toEqual({ status: "disabled" })
    expect((await api.getBand(second.id)).status).toBe("active")
  })
})
