import { expect, test } from "@playwright/test"

test("copies exact dining requirements with a canonical profile link from staff mode", async ({ page, context, baseURL }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await page.goto("/?v=discard#/p/talia/staff/food")
  await page.getByRole("button", { name: "Copy booking summary", exact: true }).click()
  await expect(page.getByRole("button", { name: "Summary copied", exact: true })).toBeVisible()
  const summary = await page.evaluate(() => navigator.clipboard.readText())
  expect(summary).toContain("Walnuts, Almonds, Pecans, Brazil nuts, Macadamia nuts")
  expect(summary).toContain(`${baseURL}/#/p/talia`)
  expect(summary).not.toContain("?v=")
  expect(summary).not.toContain("/staff")
  expect(summary).not.toContain("Lactose")
})

test("shows all demo families, custom foods, and a usable copy fallback", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", {
    configurable: true, value: { writeText: async () => { throw new Error("Clipboard permission denied") } },
  }))
  await page.goto("/#/p/alex-demo")
  for (const label of ["Milk allergies", "Egg allergies", "Fish allergies", "Crustacean allergies", "Mollusc allergies", "Seed allergies", "Cereal allergies", "Mustard allergy", "Other food allergies"]) {
    await expect(page.getByText(label, { exact: true })).toBeVisible()
  }
  await expect(page.getByText("Kiwi", { exact: true })).toBeVisible()
  await expect(page.getByText("Cod", { exact: true })).toHaveCount(0)
  await page.getByRole("button", { name: "Copy booking summary", exact: true }).click()
  await expect(page.getByRole("alert")).toContainText("copy it manually")
  const summary = await page.getByRole("textbox", { name: "Booking summary", exact: true }).inputValue()
  expect(summary).toContain("Salmon")
  expect(summary).toContain("Kiwi")
  expect(summary).not.toContain("Penicillin")
  expect(summary).not.toContain("Jamie Morgan")
  await page.getByRole("tab", { name: "Medicinal allergies" }).click()
  await expect(page.getByRole("button", { name: "Copy booking summary", exact: true })).toHaveCount(0)
})

test("Arabic copy fallback stays within a narrow screen with large text", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined }))
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto("/#/p/alex-demo")
  await page.getByRole("combobox", { name: "Language" }).click()
  await page.getByRole("option", { name: "العربية" }).click()
  await page.getByRole("button", { name: "نص كبير", exact: true }).click()
  await page.getByRole("button", { name: "نسخ ملخص الحجز", exact: true }).click()
  const summary = await page.getByRole("textbox", { name: "ملخص الحجز" }).inputValue()
  expect(summary).toContain("حليب البقر")
  expect(summary).toContain("الكيوي")
  expect(summary).not.toContain("Cow")
  const dimensions = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, width: document.documentElement.scrollWidth }))
  expect(dimensions.width).toBeLessThanOrEqual(dimensions.viewport)
})
