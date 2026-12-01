import { expect, test, type Page } from "@playwright/test"

import { devAccounts, seedBands } from "../src/features/owner/owner-seed"

const [, jordan] = devAccounts

async function startAsMe(page: Page) {
  await page.goto("/#/me")
  await page.getByRole("radio", { name: /^Me/ }).check()
  await page.getByRole("button", { name: "Continue" }).click()
  await expect(page.getByRole("heading", { level: 1, name: "Alex Morgan" })).toBeVisible()
}

/** Stand-in for signing in as someone else until Ory exists: the provider reads this preference. */
async function signInAs(page: Page, accountId: string) {
  await page.evaluate((id) => localStorage.setItem("bala.devAccount", id), accountId)
  await page.reload()
}

test("a single adult sets up their profile and previews exactly what is public", async ({ page }) => {
  await startAsMe(page)
  await expect(page.getByRole("heading", { name: "People" })).toHaveCount(0)

  await page.getByRole("link", { name: /Add Food allergies/ }).click()
  await page.getByRole("button", { name: /Legume allergies/ }).click()
  await page.getByRole("checkbox", { name: "Peanuts" }).click()
  await page.getByRole("button", { name: "Save" }).click()
  await expect(page.getByText("1 food", { exact: true })).toBeVisible()

  await page.getByRole("link", { name: /Add Emergency information/ }).click()
  await page.getByLabel("Emergency contact name").fill("Jamie Morgan")
  await page.getByLabel("Emergency contact phone").fill("+1 416-555-0142")
  await page.getByRole("button", { name: "Save" }).click()
  // Saving returns to the profile; reloading earlier would race the write.
  await expect(page.getByText("2 of 4 details")).toBeVisible()

  await page.reload()
  await page.getByRole("link", { name: "Preview" }).click()
  await expect(page.getByText("Preview: this is what someone scanning the band sees.")).toBeVisible()
  await expect(page.getByText("Peanuts").first()).toBeVisible()
  // "Me" profiles keep emergency details private until the owner publishes them.
  await expect(page.getByText("+1 416-555-0142")).toHaveCount(0)
})

test("claims a band by its link, which then opens the profile", async ({ page }) => {
  await startAsMe(page)
  const [band] = seedBands
  await page.goto(`/#/b/${band.id}/claim?code=${band.code}`)
  await expect(page.getByRole("heading", { name: "Claim this band" })).toBeVisible()
  await page.getByRole("button", { name: "Claim band" }).click()
  await expect(page.getByRole("heading", { level: 1, name: "Alex Morgan" })).toBeVisible()
  await expect(page.getByText("Active", { exact: true })).toBeVisible()

  await page.goto(`/#/b/${band.id}`)
  await expect(page.getByRole("region", { name: "Alex Morgan" })).toBeVisible()
})

test("a viewer sees only what was shared, without edit controls", async ({ page }) => {
  await page.goto("/#/me")
  await page.getByRole("radio", { name: /Someone I look after/ }).check()
  await page.getByLabel("Their full name").fill("Sam Morgan")
  await page.getByRole("button", { name: "Continue" }).click()
  await expect(page.getByRole("heading", { level: 1, name: "Sam Morgan" })).toBeVisible()
  await page.goto("/#/me/people/new")
  await page.getByRole("radio", { name: /Someone I look after/ }).check()
  await page.getByLabel("Their full name").fill("Lina Morgan")
  await page.getByRole("button", { name: "Continue" }).click()
  await expect(page.getByRole("heading", { level: 1, name: "Lina Morgan" })).toBeVisible()

  await page.goto("/#/me/sharing/invite")
  await page.getByLabel("Their email").fill(jordan.email)
  await page.getByRole("checkbox", { name: "Sam Morgan" }).click()
  await page.getByRole("button", { name: "Create invite" }).click()
  const link = await page.getByLabel("Invite link").inputValue()

  await signInAs(page, jordan.id)
  await page.goto(link)
  await page.getByRole("button", { name: "Accept invite" }).click()
  await expect(page.getByRole("heading", { level: 1, name: "Sam Morgan" })).toBeVisible()
  await expect(page.getByText("Lina Morgan")).toHaveCount(0)
  await expect(page.getByRole("link", { name: /^(Edit|Add) / })).toHaveCount(0)
  await expect(page.getByRole("button", { name: "Delete profile" })).toHaveCount(0)
})

test("the owner area reflows right-to-left in Arabic on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto("/#/p/alex-demo")
  await page.getByRole("combobox", { name: "Language" }).click()
  await page.getByRole("option", { name: "العربية" }).click()
  await page.goto("/#/me")
  await page.getByRole("radio", { name: /^أنا/ }).check()
  await page.getByRole("button", { name: "متابعة" }).click()
  await expect(page.locator("main")).toHaveAttribute("dir", "rtl")
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.getByRole("link", { name: /الحساسية الغذائية/ }).first().click()
  await expect(page.getByRole("heading", { level: 1, name: "الحساسية الغذائية" })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test("leaving an editor with unsaved changes asks first, including the back button", async ({ page }) => {
  await startAsMe(page)
  await page.getByRole("link", { name: /Edit Personal details/ }).click()
  const editorUrl = page.url()
  await page.getByLabel("First name").fill("Al")
  await page.goBack()
  const dialog = page.getByRole("alertdialog", { name: "Discard unsaved changes?" })
  await expect(dialog).toBeVisible()
  await dialog.getByRole("button", { name: "Keep editing" }).click()
  expect(page.url()).toBe(editorUrl)
  await expect(page.getByLabel("First name")).toHaveValue("Al")
})

test("an owner records a whole medicine class and a custom medicine, and the preview shows both", async ({ page }) => {
  await startAsMe(page)
  await page.getByRole("link", { name: /Add Medicine allergies/ }).click()
  await page.getByRole("button", { name: /^Penicillins/ }).click()
  await page.getByRole("checkbox", { name: "Penicillins — whole class" }).click()
  await page.getByLabel("Medicine name").fill("Metamizole")
  await page.getByRole("button", { name: "Add medicine" }).click()
  await page.getByRole("button", { name: "Save" }).click()
  await expect(page.getByText("Penicillins — whole class, Metamizole")).toBeVisible()

  await page.getByRole("link", { name: "Preview" }).click()
  await page.getByRole("tab", { name: "Medicinal allergies" }).click()
  await expect(page.getByText("Penicillins — whole class")).toBeVisible()
  await expect(page.getByText("Metamizole")).toBeVisible()
})

test("the Arabic medicine staff view fits a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto("/#/p/alex-demo")
  await page.getByRole("combobox", { name: "Language" }).click()
  await page.getByRole("option", { name: "العربية" }).click()
  await page.goto("/#/p/alex-demo/staff/medicine")
  await expect(page.getByText("البنسلينات — الفئة كاملة")).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})
