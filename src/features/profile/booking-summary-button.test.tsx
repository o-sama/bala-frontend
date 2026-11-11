import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { BookingSummaryButton } from "@/features/profile/booking-summary-button"
import { demoProfile, taliaProfile } from "@/features/profile/profile-data"

const originalClipboard = Object.getOwnPropertyDescriptor(navigator, "clipboard")
afterEach(() => {
  if (originalClipboard) Object.defineProperty(navigator, "clipboard", originalClipboard)
  else Reflect.deleteProperty(navigator, "clipboard")
})

function mockClipboard(writeText: ((text: string) => Promise<void>) | undefined) {
  Object.defineProperty(navigator, "clipboard", { value: writeText ? { writeText } : undefined, configurable: true })
}

describe("copy booking summary", () => {
  it("writes dining requirements and the actual profile link and announces success", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    mockClipboard(writeText)
    render(<BookingSummaryButton profile={taliaProfile} language="en" />)
    fireEvent.click(screen.getByRole("button", { name: "Copy booking summary" }))
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Summary copied"))
    expect(writeText).toHaveBeenCalledOnce()
    const summary = writeText.mock.calls[0][0] as string
    expect(summary).toContain("Almonds")
    expect(summary).toContain("#/p/talia")
    expect(summary).not.toContain("Penicillin")
  })

  it("offers selectable manual text if clipboard permission is denied", async () => {
    mockClipboard(vi.fn().mockRejectedValue(new Error("Permission denied")))
    render(<BookingSummaryButton profile={demoProfile} language="en" />)
    fireEvent.click(screen.getByRole("button", { name: "Copy booking summary" }))
    expect(await screen.findByRole("alert")).toHaveTextContent("copy it manually")
    const textarea = screen.getByRole("textbox", { name: "Booking summary" }) as HTMLTextAreaElement
    expect(textarea.value).toContain("Kiwi")
    expect(textarea.value).toContain("#/p/alex-demo")
    fireEvent.focus(textarea)
    expect(textarea.selectionEnd).toBe(textarea.value.length)
  })

  it("provides the same fallback when the clipboard API is absent", async () => {
    mockClipboard(undefined)
    render(<BookingSummaryButton profile={taliaProfile} language="ar" />)
    fireEvent.click(screen.getByRole("button", { name: "نسخ ملخص الحجز" }))
    expect(await screen.findByRole("alert")).toBeVisible()
    expect((screen.getByRole("textbox", { name: "ملخص الحجز" }) as HTMLTextAreaElement).value).toContain("اللوز")
  })

  it("disables repeated copying while the clipboard write is pending", async () => {
    let finishCopy: () => void = () => {}
    mockClipboard(() => new Promise<void>((resolve) => { finishCopy = resolve }))
    render(<BookingSummaryButton profile={taliaProfile} language="en" />)
    fireEvent.click(screen.getByRole("button", { name: "Copy booking summary" }))
    expect(screen.getByRole("button", { name: "Copying…" })).toBeDisabled()
    finishCopy()
    await waitFor(() => expect(screen.getByRole("button", { name: "Summary copied" })).toBeEnabled())
  })
})
