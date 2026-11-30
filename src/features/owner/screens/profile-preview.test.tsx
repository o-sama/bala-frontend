import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"

import { createLocalOwnerApi, type OwnerApi } from "../owner-api"
import { OwnerApiProvider } from "../owner-api-provider"
import { devAccounts } from "../owner-seed"
import { memoryStore } from "../owner-store"
import { OwnerArea } from "./owner-area"

let api: OwnerApi

beforeEach(() => {
  api = createLocalOwnerApi(memoryStore(), () => devAccounts[0].id)
})

describe("profile preview", () => {
  it("shows the public view with visibility applied, and switches to the staff view", async () => {
    const user = userEvent.setup()
    let sam = await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
    sam = await api.updateSection(sam.id, "foods", { selectedFoodIds: ["peanut"] }, sam.version)
    sam = await api.updateSection(sam.id, "emergency", { emergencyInfo: { carriesEpinephrine: true, contactName: "Alex", contactPhone: "+1 416-555-0142" } }, sam.version)
    sam = await api.updateSection(sam.id, "visibility", { showContactPhone: false }, sam.version)

    window.location.hash = `#/me/people/${sam.id}/preview`
    render(<OwnerApiProvider api={api}><OwnerArea language="en" /></OwnerApiProvider>)

    expect(await screen.findByText("Preview: this is what someone scanning the band sees.")).toBeInTheDocument()
    expect(screen.getByRole("heading", { level: 1, name: "Sam" })).toBeInTheDocument()
    expect(screen.getAllByText("Peanuts").length).toBeGreaterThan(0)
    expect(screen.queryByText("+1 416-555-0142")).not.toBeInTheDocument()
    expect(screen.getAllByText("Alex").length).toBeGreaterThan(0)

    await user.click(screen.getByRole("button", { name: "Staff view" }))
    expect(await screen.findByText("Please show the kitchen")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Staff view" })).toHaveAttribute("aria-pressed", "true")
  })
})
