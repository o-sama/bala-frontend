import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"

import type { SupportedLanguage } from "@/features/profile/translations"
import { createLocalOwnerApi, type OwnerApi } from "../owner-api"
import { OwnerApiProvider } from "../owner-api-provider"
import { devAccounts } from "../owner-seed"
import { memoryStore } from "../owner-store"
import type { Person } from "../owner-types"
import { OwnerArea } from "./owner-area"

const [alex, jordan] = devAccounts
let accountId = alex.id
let api: OwnerApi
let sam: Person

function openEditor(section: string, language: SupportedLanguage = "en") {
  window.location.hash = `#/me/people/${sam.id}/${section}`
  return render(
    <OwnerApiProvider api={api} accountId={accountId}>
      <OwnerArea language={language} />
    </OwnerApiProvider>,
  )
}

async function saved() {
  await waitFor(() => expect(window.location.hash).toBe(`#/me/people/${sam.id}`))
  return api.getPerson(sam.id)
}

beforeEach(async () => {
  accountId = alex.id
  api = createLocalOwnerApi(memoryStore(), () => accountId)
  sam = await api.createPerson({ fullName: "Sam Morgan", relationship: "cared-for" })
})

describe("section editors", () => {
  it("saves catalogue foods and a custom food written in the owner's language", async () => {
    const user = userEvent.setup()
    openEditor("foods", "fr")
    // Families start collapsed for a new profile; owners open the one they need.
    await user.click(await screen.findByRole("button", { name: /légumineuses/i }))
    await user.click(await screen.findByRole("checkbox", { name: "Arachides" }))
    await user.type(screen.getByLabelText("Nom de l’aliment"), "Kiwi doré")
    await user.click(screen.getByRole("button", { name: "Ajouter l’aliment" }))
    await user.click(screen.getByRole("button", { name: "Enregistrer" }))
    const person = await saved()
    expect(person.profile.selectedFoodIds).toEqual(["peanut"])
    expect(person.profile.customFoodAllergies).toEqual([{ id: expect.any(String), name: { original: "fr", values: { fr: "Kiwi doré" } } }])
    expect(person.completedSections).toContain("foods")
  })

  it("saves and clears an opt-in date of birth", async () => {
    const user = userEvent.setup()
    const { unmount } = openEditor("details")
    await user.type(await screen.findByLabelText("Date of birth (optional)"), "2018-06-15")
    await user.click(screen.getByRole("button", { name: "Save" }))
    expect((await saved()).dateOfBirth).toBe("2018-06-15")
    unmount()

    sam = await api.getPerson(sam.id)
    openEditor("details")
    await user.click(await screen.findByRole("button", { name: "Remove date" }))
    await user.click(screen.getByRole("button", { name: "Save" }))
    expect((await saved()).dateOfBirth).toBeUndefined()
  })

  it("offers birth display only once a date of birth exists", async () => {
    const user = userEvent.setup()
    const { unmount } = openEditor("visibility")
    expect(await screen.findByText("Add a date of birth under Personal details to show it.")).toBeInTheDocument()
    expect(screen.queryByRole("radio", { name: "Age only" })).not.toBeInTheDocument()
    unmount()

    sam = await api.updateSection(sam.id, "details", { dateOfBirth: "2018-06-15" }, sam.version)
    openEditor("visibility")
    expect(await screen.findByRole("radio", { name: "Hidden" })).toBeChecked()
    await user.click(screen.getByRole("radio", { name: "Age only" }))
    await user.click(screen.getByRole("button", { name: "Save" }))
    expect((await saved()).visibility.birthDisplay).toBe("age")
  })

  it("saves an epinephrine location with an added translation", async () => {
    const user = userEvent.setup()
    openEditor("emergency")
    await user.click(await screen.findByRole("checkbox", { name: "Carries epinephrine (e.g. an EpiPen)" }))
    await user.type(screen.getByLabelText("Where it’s kept"), "Backpack")
    await user.click(screen.getByRole("button", { name: "Add translation" }))
    await user.click(screen.getByRole("combobox", { name: "Language" }))
    await user.click(await screen.findByRole("option", { name: "العربية" }))
    await user.type(screen.getByLabelText("In العربية"), "الحقيبة")
    await user.type(screen.getByLabelText("Emergency contact phone"), "+1 416-555-0142")
    await user.click(screen.getByRole("button", { name: "Save" }))
    const person = await saved()
    expect(person.profile.emergencyInfo).toMatchObject({
      carriesEpinephrine: true,
      epinephrineLocation: { original: "en", values: { en: "Backpack", ar: "الحقيبة" } },
      contactPhone: "+1 416-555-0142",
    })
  })

  it("rejects a care plan link that is not https", async () => {
    const user = userEvent.setup()
    openEditor("emergency")
    await user.type(await screen.findByLabelText("Care plan link"), "http://example.com")
    await user.click(screen.getByRole("button", { name: "Save" }))
    expect(await screen.findByText("Enter a link that starts with https://")).toBeInTheDocument()
    expect(window.location.hash).toBe(`#/me/people/${sam.id}/emergency`)
  })

  it("selects a whole class, locking its drugs, and saves the class reaction", async () => {
    const user = userEvent.setup()
    openEditor("medicines")
    await user.click(await screen.findByRole("button", { name: /^Penicillins/ }))
    await user.click(screen.getByRole("checkbox", { name: "Penicillins — whole class" }))
    const amoxicillin = screen.getByRole("checkbox", { name: "Amoxicillin" })
    expect(amoxicillin).toHaveAttribute("aria-checked", "true")
    expect(amoxicillin).toHaveAttribute("aria-disabled", "true")
    await user.type(within(screen.getByRole("group", { name: "Penicillins — whole class" })).getByLabelText("Reaction (optional)"), "Hives")
    await user.click(screen.getByRole("button", { name: "Save" }))
    const { medicineAllergies } = (await saved()).profile
    expect(medicineAllergies.classIds).toEqual(["penicillins"])
    expect(medicineAllergies.drugIds).toEqual([])
    expect(medicineAllergies.details.penicillins?.reaction).toEqual({ original: "en", values: { en: "Hives" } })
  })

  it("saves a specific drug and a custom medicine, refusing catalogue duplicates", async () => {
    const user = userEvent.setup()
    openEditor("medicines")
    await user.click(await screen.findByRole("button", { name: /^NSAIDs/ }))
    await user.click(screen.getByRole("checkbox", { name: "Ibuprofen" }))
    await user.type(screen.getByLabelText("Medicine name"), "IBUPROFEN")
    await user.click(screen.getByRole("button", { name: "Add medicine" }))
    expect(screen.getByText("This medicine is already on the list.")).toBeInTheDocument()
    await user.clear(screen.getByLabelText("Medicine name"))
    await user.type(screen.getByLabelText("Medicine name"), "Metamizole")
    await user.click(screen.getByRole("button", { name: "Add medicine" }))
    await user.click(screen.getByRole("button", { name: "Save" }))
    const { medicineAllergies } = (await saved()).profile
    expect(medicineAllergies.drugIds).toEqual(["ibuprofen"])
    expect(medicineAllergies.custom).toEqual([{ id: expect.any(String), name: { original: "en", values: { en: "Metamizole" } } }])
  })

  it("carries a drug's recorded reaction over to its class when the whole class is selected", async () => {
    const user = userEvent.setup()
    openEditor("medicines")
    await user.click(await screen.findByRole("button", { name: /^Penicillins/ }))
    await user.click(screen.getByRole("checkbox", { name: "Amoxicillin" }))
    await user.type(within(screen.getByRole("group", { name: "Amoxicillin" })).getByLabelText("Reaction (optional)"), "Anaphylaxis")
    await user.click(screen.getByRole("checkbox", { name: "Penicillins — whole class" }))
    expect(within(screen.getByRole("group", { name: "Penicillins — whole class" })).getByLabelText("Reaction (optional)")).toHaveValue("Anaphylaxis")
    await user.click(screen.getByRole("button", { name: "Save" }))
    const { medicineAllergies } = (await saved()).profile
    expect(medicineAllergies.details.penicillins?.reaction).toEqual({ original: "en", values: { en: "Anaphylaxis" } })
  })

  it("drops a class's reaction when the class is unselected", async () => {
    const user = userEvent.setup()
    openEditor("medicines")
    await user.click(await screen.findByRole("button", { name: /^Opioids/ }))
    await user.click(screen.getByRole("checkbox", { name: "Opioids — whole class" }))
    await user.type(within(screen.getByRole("group", { name: "Opioids — whole class" })).getByLabelText("Reaction (optional)"), "Nausea")
    await user.click(screen.getByRole("checkbox", { name: "Opioids — whole class" }))
    await user.click(screen.getByRole("button", { name: "Save" }))
    const { medicineAllergies } = (await saved()).profile
    expect(medicineAllergies.classIds).toEqual([])
    expect(medicineAllergies.details).toEqual({})
  })

  it("finds drugs by name", async () => {
    const user = userEvent.setup()
    openEditor("medicines")
    await user.type(await screen.findByRole("searchbox", { name: "Search medicines" }), "amox")
    expect(screen.getByRole("checkbox", { name: "Amoxicillin" })).toBeInTheDocument()
    expect(screen.getByRole("checkbox", { name: "Amoxicillin-clavulanate" })).toBeInTheDocument()
    expect(screen.queryByRole("checkbox", { name: "Ampicillin" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /^NSAIDs/ })).not.toBeInTheDocument()
  })

  it("counts saving 'none' as completing a section", async () => {
    const user = userEvent.setup()
    openEditor("sensitivities")
    await user.click(await screen.findByRole("checkbox", { name: "Lactose" }))
    await user.click(screen.getByRole("checkbox", { name: "Lactose" }))
    await user.click(screen.getByRole("button", { name: "Save" }))
    expect((await saved()).completedSections).toContain("sensitivities")
  })

  it("shows viewers the full details read-only, including what isn't public", async () => {
    sam = await api.updateSection(sam.id, "emergency", { emergencyInfo: { carriesEpinephrine: false, contactPhone: "+1 416-555-0142" } }, sam.version)
    sam = await api.updateSection(sam.id, "visibility", { showContactPhone: false }, sam.version)
    const invite = await api.createInvite({ email: jordan.email, access: [{ personId: sam.id, role: "viewer" }] })
    accountId = jordan.id
    await api.acceptInvite(invite.id)
    openEditor("emergency")
    expect(await screen.findByText(/You can view this profile but not change it/)).toBeInTheDocument()
    expect(screen.getByLabelText("Emergency contact phone")).toHaveValue("+1 416-555-0142")
    expect(screen.getByLabelText("Emergency contact phone")).toBeDisabled()
    expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument()
  })
})
