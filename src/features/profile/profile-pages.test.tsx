import { useState, type ComponentProps } from "react"
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { demoProfile, taliaProfile } from "@/features/profile/profile-data"
import { PublicProfilePage as BasePublicProfilePage } from "@/features/profile/public-profile-page"
import { StaffViewPage } from "@/features/profile/staff-view-page"

const handlers = {
  onLanguageChange: vi.fn(),
  onShowToStaff: vi.fn(),
  onBack: vi.fn(),
}

type TestPublicProfilePageProps = Omit<
  ComponentProps<typeof BasePublicProfilePage>,
  "activeSection" | "onActiveSectionChange"
>

function PublicProfilePage(props: TestPublicProfilePageProps) {
  const [activeSection, setActiveSection] = useState<"food" | "medicine">("food")
  return (
    <BasePublicProfilePage
      {...props}
      activeSection={activeSection}
      onActiveSectionChange={setActiveSection}
    />
  )
}

describe("profile priorities", () => {
  it("shows Talia's exact allergy list without unconfigured sections", () => {
    render(
      <PublicProfilePage
        profile={taliaProfile}
        language="en"
       
        onShowToStaff={handlers.onShowToStaff}
      />,
    )

    for (const food of ["Walnuts", "Almonds", "Pecans", "Brazil nuts", "Macadamia nuts"]) {
      expect(screen.getByText(food)).toBeInTheDocument()
    }
    expect(screen.queryByRole("heading", { name: "Sensitivities (not allergies)" })).not.toBeInTheDocument()
    expect(screen.queryByRole("tab", { name: "Medicinal allergies" })).not.toBeInTheDocument()
  })

  it("groups every strict food allergy in one card with each family named once", () => {
    render(
      <PublicProfilePage
        profile={demoProfile}
        language="en"
       
        onShowToStaff={handlers.onShowToStaff}
      />,
    )

    const board = screen.getByRole("region", { name: "Allergies — strict avoidance" })
    expect(screen.queryAllByText("Strict avoidance")).toHaveLength(0)
    expect(within(board).getAllByText("Tree nut allergies")).toHaveLength(1)
    for (const food of ["Walnuts", "Cashews", "Peanuts", "Soy", "Salmon", "Kiwi"]) {
      expect(within(board).getByText(food)).toBeInTheDocument()
    }
    expect(within(board).getByText("Other food allergies")).toBeInTheDocument()
  })

  it("shows Alex's medicine allergies in a separate tab", async () => {
    const user = userEvent.setup()
    render(
      <PublicProfilePage
        profile={demoProfile}
        language="en"
       
        onShowToStaff={handlers.onShowToStaff}
      />,
    )

    expect(screen.getByRole("tab", { name: "Food allergies" })).toHaveAttribute("aria-selected", "true")
    expect(screen.getByRole("tab", { name: "Medicinal allergies" })).toHaveAttribute("aria-selected", "false")
    expect(screen.getByText("Legume allergies")).toBeInTheDocument()
    expect(screen.getByText("Soy")).toBeInTheDocument()
    expect(screen.queryByText("Penicillins — whole class")).not.toBeInTheDocument()

    await user.click(screen.getByRole("tab", { name: "Medicinal allergies" }))

    expect(screen.getByRole("tab", { name: "Medicinal allergies" })).toHaveAttribute("aria-selected", "true")
    expect(screen.getByText("Penicillins — whole class")).toBeInTheDocument()
    expect(screen.getByText(/^Includes .*Amoxicillin/)).toBeInTheDocument()
    expect(screen.getByText("These medicine allergies are separate from food allergies.")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Open emergency care plan" })).toHaveAttribute(
      "href",
      "./alex-demo-emergency-plan.html",
    )
  })

  it("lists a specific drug under its class name", async () => {
    const user = userEvent.setup()
    const profile = { ...demoProfile, medicineAllergies: { classIds: [], drugIds: ["ibuprofen" as const], custom: [], details: {} } }
    render(<PublicProfilePage profile={profile} language="en" onShowToStaff={handlers.onShowToStaff} />)
    await user.click(screen.getByRole("tab", { name: "Medicinal allergies" }))
    expect(screen.getByText("Ibuprofen")).toBeInTheDocument()
    expect(screen.getByText("NSAIDs (anti-inflammatory painkillers)")).toBeInTheDocument()
  })

  it("shows the medicine tab and staff view for a custom medicine alone, marking untranslated names", async () => {
    const user = userEvent.setup()
    const profile = { ...taliaProfile, medicineAllergies: { classIds: [], drugIds: [], custom: [{ id: "c1", name: { fr: "Métamizole" } }], details: {} } }
    const { unmount } = render(<PublicProfilePage profile={profile} language="en" onShowToStaff={handlers.onShowToStaff} />)
    await user.click(screen.getByRole("tab", { name: "Medicinal allergies" }))
    expect(screen.getByText("Métamizole")).toBeInTheDocument()
    expect(screen.getByText("Written in Français")).toBeInTheDocument()
    unmount()
    render(<StaffViewPage profile={profile} language="en" section="medicine" onLanguageChange={handlers.onLanguageChange} onBack={handlers.onBack} />)
    expect(screen.getByRole("heading", { name: "Medicinal allergy — do not administer" })).toBeInTheDocument()
    expect(screen.getByText("Métamizole")).toBeInTheDocument()
  })

  it("opens staff mode for the currently selected visitor tab", async () => {
    const user = userEvent.setup()
    const onShowToStaff = vi.fn()
    render(
      <PublicProfilePage
        profile={demoProfile}
        language="en"
       
        onShowToStaff={onShowToStaff}
      />,
    )

    await user.click(screen.getByRole("tab", { name: "Medicinal allergies" }))
    await user.click(screen.getByRole("button", { name: "Show to staff" }))

    expect(onShowToStaff).toHaveBeenCalledWith("medicine")
  })

  it("shows optional profile medicine details in visitor and staff views", async () => {
    const user = userEvent.setup()
    const { unmount } = render(
      <PublicProfilePage profile={demoProfile} language="en" onShowToStaff={handlers.onShowToStaff} />,
    )
    await user.click(screen.getByRole("tab", { name: "Medicinal allergies" }))
    expect(screen.getByText("Recorded reaction")).toBeInTheDocument()
    expect(screen.getByText("Hives and itching")).toBeInTheDocument()
    unmount()
    render(<StaffViewPage profile={demoProfile} language="en" section="medicine" onLanguageChange={handlers.onLanguageChange} onBack={handlers.onBack} />)
    expect(screen.getByText("Hives and itching")).toBeInTheDocument()
  })

  it("omits optional medicine fields when not configured", () => {
    render(<StaffViewPage profile={{ ...demoProfile, medicineAllergies: { ...demoProfile.medicineAllergies!, details: {} } }} language="en" section="medicine" onLanguageChange={handlers.onLanguageChange} onBack={handlers.onBack} />)
    expect(screen.queryByText("Recorded reaction")).not.toBeInTheDocument()
    expect(screen.queryByText("Profile notes")).not.toBeInTheDocument()
  })

  it("shows configured emergency information while allowing every PII field to be omitted", () => {
    const profileWithoutEmergencyPii = {
      ...demoProfile,
      emergencyInfo: { carriesEpinephrine: true, epinephrineLocation: "Medical bag" },
    }

    render(
      <PublicProfilePage
        profile={profileWithoutEmergencyPii}
        language="en"
       
        onShowToStaff={handlers.onShowToStaff}
      />,
    )

    expect(screen.getByRole("heading", { name: "Emergency information" })).toBeInTheDocument()
    expect(screen.getByText("Location: Medical bag")).toBeInTheDocument()
    expect(screen.queryByText("Emergency contact")).not.toBeInTheDocument()
    expect(screen.queryByRole("link", { name: "Open emergency care plan" })).not.toBeInTheDocument()
  })

  it("puts a compact emergency summary with a call link before the allergy list", () => {
    render(
      <PublicProfilePage
        profile={demoProfile}
        language="en"
       
        onShowToStaff={handlers.onShowToStaff}
      />,
    )

    const summary = screen.getByRole("complementary", { name: "Emergency information" })
    expect(within(summary).getByText("Carries epinephrine")).toBeInTheDocument()
    expect(within(summary).getByRole("link", { name: /Jamie Morgan/ })).toHaveAttribute("href", expect.stringMatching(/^tel:/))
    expect(within(summary).getByRole("link", { name: "All emergency details" })).toHaveAttribute("href", "#emergency-heading")
    const board = screen.getByRole("region", { name: "Allergies — strict avoidance" })
    expect(summary.compareDocumentPosition(board) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it("moves focus to the full emergency card from the summary shortcut", async () => {
    const user = userEvent.setup()
    const scrollIntoView = vi.fn()
    Element.prototype.scrollIntoView = scrollIntoView
    render(<StaffViewPage profile={demoProfile} language="en" section="food" onLanguageChange={handlers.onLanguageChange} onBack={handlers.onBack} />)

    await user.click(screen.getByRole("link", { name: "All emergency details" }))

    expect(screen.getByRole("heading", { name: "Emergency information" })).toHaveFocus()
    expect(scrollIntoView).toHaveBeenCalled()
  })

  it("dials the emergency contact without display formatting", () => {
    render(<PublicProfilePage profile={demoProfile} language="en" onShowToStaff={handlers.onShowToStaff} />)
    for (const link of screen.getAllByRole("link", { name: /416-555-0142|Jamie Morgan/ })) {
      expect(link).toHaveAttribute("href", "tel:+14165550142")
    }
  })

  it("lists custom food allergies on the staff allergy ticket", () => {
    render(<StaffViewPage profile={demoProfile} language="en" section="food" onLanguageChange={handlers.onLanguageChange} onBack={handlers.onBack} />)
    const ticket = screen.getByRole("region", { name: "Allergies — strict avoidance" })
    expect(within(ticket).getByText("Kiwi")).toBeInTheDocument()
    expect(within(ticket).getByText("Other food allergies")).toBeInTheDocument()
    expect(within(ticket).getByText("Walnuts")).toBeInTheDocument()
  })

  it("uses the emergency summary instead of a duplicate shortcut in staff mode", () => {
    render(<StaffViewPage profile={demoProfile} language="en" section="food" onLanguageChange={handlers.onLanguageChange} onBack={handlers.onBack} />)

    expect(screen.queryByRole("link", { name: "Emergency information" })).not.toBeInTheDocument()
    const summary = screen.getByRole("complementary", { name: "Emergency information" })
    expect(within(summary).getByRole("link", { name: "All emergency details" })).toBeInTheDocument()
  })

  it("gives every profile and staff view exactly one page-level heading", async () => {
    const user = userEvent.setup()
    const { unmount } = render(
      <PublicProfilePage profile={demoProfile} language="en" onShowToStaff={handlers.onShowToStaff} />,
    )
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1)
    await user.click(screen.getByRole("tab", { name: "Medicinal allergies" }))
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1)
    unmount()

    for (const section of ["food", "medicine"] as const) {
      const view = render(<StaffViewPage profile={demoProfile} language="en" section={section} onLanguageChange={handlers.onLanguageChange} onBack={handlers.onBack} />)
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Alex Morgan")
      view.unmount()
    }
  })

  it("warns visitors and staff when an unknown link falls back to the demo profile", () => {
    const notice = "This link isn’t linked to a Bala profile. You are viewing a demo, not this person’s allergies."
    const { unmount } = render(
      <PublicProfilePage profile={demoProfile} isDemoFallback language="en" onShowToStaff={handlers.onShowToStaff} />,
    )
    expect(screen.getByRole("alert")).toHaveTextContent(notice)
    unmount()

    const staff = render(<StaffViewPage profile={demoProfile} isDemoFallback language="en" section="food" onLanguageChange={handlers.onLanguageChange} onBack={handlers.onBack} />)
    expect(screen.getByRole("alert")).toHaveTextContent(notice)
    staff.unmount()

    render(<PublicProfilePage profile={demoProfile} language="en" onShowToStaff={handlers.onShowToStaff} />)
    expect(screen.queryByText(notice)).not.toBeInTheDocument()
  })

  it("hides emergency information when it is not configured", () => {
    render(
      <PublicProfilePage
        profile={taliaProfile}
        language="en"
       
        onShowToStaff={handlers.onShowToStaff}
      />,
    )

    expect(screen.queryByRole("heading", { name: "Emergency information" })).not.toBeInTheDocument()
    expect(screen.queryByRole("complementary", { name: "Emergency information" })).not.toBeInTheDocument()
  })

  it("lets a visitor enable large text", async () => {
    const user = userEvent.setup()
    render(
      <PublicProfilePage
        profile={demoProfile}
        language="en"
       
        onShowToStaff={handlers.onShowToStaff}
      />,
    )

    const largeTextButton = screen.getByRole("button", { name: "Large text" })
    expect(largeTextButton).toHaveAttribute("aria-pressed", "false")
    await user.click(largeTextButton)
    expect(largeTextButton).toHaveAttribute("aria-pressed", "true")
    expect(screen.getByRole("main")).toHaveClass("large-text-mode")
  })

  it("keeps profile metadata at the top and emphasizes the unlisted-food notice", () => {
    render(
      <PublicProfilePage
        profile={demoProfile}
        language="en"
       
        onShowToStaff={handlers.onShowToStaff}
      />,
    )

    expect(screen.getByText("Last updated: Nov 11, 2026")).toBeInTheDocument()
    expect(screen.queryByText(/Share with your kitchen/)).not.toBeInTheDocument()
    expect(screen.queryByRole("contentinfo")).not.toBeInTheDocument()
    expect(screen.getByRole("note")).toHaveTextContent("Foods not listed here have not been marked as safe.")
  })

  it("shows Alex's celiac disease as a strict condition rather than a sensitivity", () => {
    render(
      <PublicProfilePage
        profile={demoProfile}
        language="en"
       
        onShowToStaff={handlers.onShowToStaff}
      />,
    )

    const strictFoodNeeds = screen.getByRole("group", { name: "Food allergies" })
    expect(within(strictFoodNeeds).getByRole("heading", { name: "Celiac disease" })).toBeInTheDocument()
    expect(screen.getByText("Strictly gluten-free")).toBeInTheDocument()
    expect(
      screen.getByText("Serious autoimmune condition. Even small amounts of gluten or cross-contact can make food unsafe."),
    ).toBeInTheDocument()
    expect(screen.getByText("Avoid wheat, barley, rye, and cross-contact with gluten.")).toBeInTheDocument()
  })

  it("shows configured sensitivities as a separate, lower-priority request", () => {
    render(
      <PublicProfilePage
        profile={demoProfile}
        language="en"
       
        onShowToStaff={handlers.onShowToStaff}
      />,
    )

    expect(screen.getByRole("heading", { name: "Sensitivities (not allergies)" })).toBeInTheDocument()
    expect(screen.getByText("Avoid if possible")).toBeInTheDocument()
    expect(screen.getByText("Lactose")).toBeInTheDocument()
  })

  it("hides the sensitivity section when none are configured", () => {
    render(
      <PublicProfilePage
        profile={{ ...demoProfile, sensitivityIds: [] }}
        language="en"
       
        onShowToStaff={handlers.onShowToStaff}
      />,
    )

    expect(screen.queryByRole("heading", { name: "Sensitivities (not allergies)" })).not.toBeInTheDocument()
  })

  it("shows only food-related information and the preparation checklist in food staff mode", () => {
    render(
      <StaffViewPage
        profile={demoProfile}
        language="en"
        onLanguageChange={handlers.onLanguageChange}
        onBack={handlers.onBack}
      />,
    )

    expect(screen.getByRole("heading", { name: "Allergies — strict avoidance" })).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Celiac disease — strict gluten-free" })).toBeInTheDocument()
    expect(screen.queryByRole("heading", { name: "Medicinal allergy — do not administer" })).not.toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Sensitivities — avoid if possible" })).toBeInTheDocument()
    expect(screen.getByText("Avoid ingredients and cross-contact")).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Safe preparation checklist" })).toBeInTheDocument()
  })

  it("shows only medicine information in medicine staff mode", () => {
    render(
      <StaffViewPage
        profile={demoProfile}
        language="en"
        section="medicine"
        onLanguageChange={handlers.onLanguageChange}
        onBack={handlers.onBack}
      />,
    )

    expect(screen.getByText("Please show medical personnel")).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Medicinal allergy — do not administer" })).toBeInTheDocument()
    expect(screen.queryByRole("heading", { name: "Allergies — strict avoidance" })).not.toBeInTheDocument()
    expect(screen.queryByRole("heading", { name: "Celiac disease — strict gluten-free" })).not.toBeInTheDocument()
    expect(screen.queryByRole("heading", { name: "Safe preparation checklist" })).not.toBeInTheDocument()
    expect(screen.getByText("Do not administer the listed medicine. Confirm a safe alternative with qualified medical personnel.")).toBeInTheDocument()
    expect(screen.queryByText("Tell me if my meal cannot be prepared to meet these needs.")).not.toBeInTheDocument()
  })

  it("gives staff an interactive preparation checklist", async () => {
    const user = userEvent.setup()
    render(
      <StaffViewPage
        profile={demoProfile}
        language="en"
        onLanguageChange={handlers.onLanguageChange}
        onBack={handlers.onBack}
      />,
    )

    const ingredientCheck = screen.getByRole("checkbox", {
      name: "Check every ingredient and label for the listed allergens.",
    })
    expect(ingredientCheck).not.toBeChecked()
    await user.click(ingredientCheck)
    expect(ingredientCheck).toBeChecked()
  })

  it("passes Arabic direction into the tab component instead of its LTR default", () => {
    render(<PublicProfilePage profile={demoProfile} language="ar" onShowToStaff={handlers.onShowToStaff} />)
    expect(screen.getByRole("tabpanel").closest("[dir]")).toHaveAttribute("dir", "rtl")
    expect(screen.getByRole("tablist").closest("[dir]")).toHaveAttribute("dir", "rtl")
  })

  it("renders Arabic staff copy with right-to-left direction", () => {
    render(
      <StaffViewPage
        profile={taliaProfile}
        language="ar"
        onLanguageChange={handlers.onLanguageChange}
        onBack={handlers.onBack}
      />,
    )

    expect(screen.getByRole("main")).toHaveAttribute("dir", "rtl")
    expect(screen.getByRole("heading", { name: "الحساسية — تجنّب تام" })).toBeInTheDocument()
    expect(screen.getByText("الجوز")).toBeInTheDocument()
  })
})

describe("opt-in birth details and original-language markers", () => {
  it("shows the age on the band in the visitor and staff views", () => {
    const profile = { ...taliaProfile, birth: { display: "age" as const, age: 8 } }
    const { unmount } = render(<PublicProfilePage profile={profile} language="en" onShowToStaff={handlers.onShowToStaff} />)
    expect(screen.getByRole("region", { name: "Talia" })).toHaveTextContent("Age 8")
    unmount()
    render(<StaffViewPage profile={profile} language="en" section="food" onLanguageChange={handlers.onLanguageChange} onBack={handlers.onBack} />)
    expect(screen.getByRole("region", { name: "Talia" })).toHaveTextContent("Age 8")
  })

  it("shows the full birth date when chosen", () => {
    const profile = { ...taliaProfile, birth: { display: "date" as const, date: "2018-06-15" } }
    render(<PublicProfilePage profile={profile} language="en" onShowToStaff={handlers.onShowToStaff} />)
    const expected = new Intl.DateTimeFormat("en-CA", { dateStyle: "long" }).format(new Date(2018, 5, 15))
    expect(screen.getByRole("region", { name: "Talia" })).toHaveTextContent(expected)
  })

  it("marks owner-written text shown in a language other than the reader's", () => {
    const profile = { ...taliaProfile, customFoodAllergies: [{ id: "golden-kiwi", name: { fr: "Kiwi doré" } }] }
    const { unmount } = render(<PublicProfilePage profile={profile} language="en" onShowToStaff={handlers.onShowToStaff} />)
    expect(screen.getByText("Written in Français")).toBeInTheDocument()
    unmount()
    render(<PublicProfilePage profile={profile} language="fr" onShowToStaff={handlers.onShowToStaff} />)
    expect(screen.queryByText(/Rédigé en|Written in/)).not.toBeInTheDocument()
  })
})
