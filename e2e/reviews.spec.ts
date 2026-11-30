import { expect, test, type Page } from "@playwright/test"

// The Google boundary is mocked; storage, navigation, image decoding and UI are real.
// A live Google key is deliberately not required by the test suite.
async function mockGoogleMaps(page: Page) {
  await page.addInitScript(() => {
    class Place {
      id: string
      displayName = "Jacobs & Co."
      formattedAddress = "Toronto, Ontario"
      location = { lat: () => 43.65, lng: () => -79.38 }
      constructor({ id }: { id: string }) { this.id = id }
      async fetchFields() { return this }
    }
    class Autocomplete extends HTMLElement {
      constructor() {
        super()
        const input = document.createElement("input")
        input.setAttribute("aria-label", "Search for a place")
        const button = document.createElement("button")
        button.textContent = "Choose Jacobs & Co."
        button.onclick = () => {
          const event = Object.assign(new Event("gmp-select"), { placePrediction: { toPlace: () => new Place({ id: "test-jacobs-id" }) } })
          this.dispatchEvent(event)
        }
        this.append(input, button)
      }
    }
    customElements.define("test-place-autocomplete", Autocomplete)
    Object.assign(window, { google: { maps: {
      Map: class { setCenter() {} setZoom() {} },
      marker: { AdvancedMarkerElement: class {} },
      places: { PlaceAutocompleteElement: Autocomplete, Place },
      event: { clearInstanceListeners() {} },
    } } })
  })
}

async function fillReview(page: Page) {
  await page.goto("/#/p/alex-demo/places")
  await page.getByRole("button", { name: "Choose Jacobs & Co." }).click()
  await expect(page.getByText("Jacobs & Co.", { exact: true })).toBeVisible()
  await page.getByRole("group", { name: /Overall rating/ }).getByRole("radio", { name: "4 stars" }).check()
  await page.getByLabel(/Written review/).fill("Staff took time to discuss ingredients with me.")
}

test("navigation switches views, preserves the profile and keeps staff mode focused", async ({ page }, testInfo) => {
  await page.goto("/#/p/talia")
  const navigation = page.getByRole("navigation", { name: "Main navigation" })
  await navigation.getByRole("link", { name: "Places", exact: true }).click()
  await expect(page).toHaveURL(/p\/talia\/places$/)
  await expect(navigation.getByRole("link", { name: "Places", exact: true })).toHaveAttribute("aria-current", "page")
  await expect(page.getByRole("heading", { name: "Places & experiences" })).toBeVisible()
  await page.screenshot({ path: `output/playwright/places-${testInfo.project.name}.png`, fullPage: true })
  const navigationBox = await navigation.boundingBox()
  if (page.viewportSize()!.width < 640) expect(navigationBox!.y).toBeGreaterThan(page.viewportSize()!.height - 120)
  else expect(navigationBox!.y).toBeLessThan(100)
  await navigation.getByRole("link", { name: "My reviews" }).click()
  await expect(page.getByRole("heading", { name: "Every place has a story" })).toBeVisible()
  await navigation.getByRole("link", { name: "Profile", exact: true }).click()
  await page.getByRole("button", { name: "Show to staff" }).click()
  await expect(navigation).toHaveCount(0)
})

test("saves ratings, photos and tags across reloads without persisting Google details", async ({ page }, testInfo) => {
  await mockGoogleMaps(page)
  await fillReview(page)
  await page.getByRole("group", { name: "Allergy accommodation" }).getByRole("radio", { name: "5 stars" }).check()
  await page.getByLabel(/Custom tags/).fill("Helpful staff")
  await page.getByRole("button", { name: "Add tag", exact: true }).click()
  await page.getByLabel(/Custom tags/).fill("Would return")
  await page.getByLabel(/Photos \(optional\)/).setInputFiles({
    name: "meal.png", mimeType: "image/png",
    buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=", "base64"),
  })
  await expect(page.getByRole("button", { name: "Remove photo 1" })).toBeVisible()
  await page.getByRole("button", { name: "Save review", exact: true }).click()
  await expect(page).toHaveURL(/p\/alex-demo\/reviews$/)
  await page.reload()
  const review = page.getByRole("article")
  await expect(review.getByRole("heading", { name: "Jacobs & Co." })).toBeVisible()
  await expect(review.getByText("4/5", { exact: true })).toBeVisible()
  await expect(review.getByText("5/5", { exact: true })).toBeVisible()
  await expect(review.getByText("Helpful staff", { exact: true })).toBeVisible()
  await expect(review.getByText("Would return", { exact: true })).toBeVisible()
  await page.screenshot({ path: `output/playwright/reviews-${testInfo.project.name}.png`, fullPage: true })
  const photo = review.getByRole("img", { name: "Review photo 1" })
  await photo.scrollIntoViewIfNeeded()
  await expect.poll(() => photo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(1)
  const saved = await page.evaluate(() => new Promise<Record<string, unknown>>((resolve) => {
    const request = indexedDB.open("bala-reviews")
    request.onsuccess = () => {
      const database = request.result
      const transaction = database.transaction("reviews", "readonly")
      const getAll = transaction.objectStore("reviews").getAll()
      transaction.oncomplete = () => { database.close(); resolve(getAll.result[0]) }
    }
  }))
  expect(saved.placeId).toBe("test-jacobs-id")
  expect(saved).not.toHaveProperty("name")
  expect(saved).not.toHaveProperty("address")
  expect(saved).not.toHaveProperty("displayName")
  await page.goto("/#/p/talia/reviews")
  await expect(page.getByRole("article")).toHaveCount(0)
  await expect(page.getByRole("heading", { name: "Every place has a story" })).toBeVisible()
})

test("clears a previous place selection when the user starts a new search", async ({ page }) => {
  await mockGoogleMaps(page)
  await fillReview(page)
  await page.getByRole("textbox", { name: "Search for a place" }).fill("Another restaurant")
  await page.getByRole("button", { name: "Save review", exact: true }).click()
  await expect(page.getByRole("alert")).toContainText("Choose a place")
  await page.getByRole("button", { name: "Choose Jacobs & Co." }).click()
  await page.getByRole("button", { name: "Save review", exact: true }).click()
  await expect(page.getByRole("article").getByText("Not assessed", { exact: true })).toBeVisible()
})

test("retains the review when storage fails and allows a retry", async ({ page }) => {
  await mockGoogleMaps(page)
  await fillReview(page)
  const database = await page.evaluateHandle(() => window.indexedDB)
  await page.evaluate(() => Object.defineProperty(window, "indexedDB", { value: undefined, configurable: true }))
  await page.getByRole("button", { name: "Save review", exact: true }).click()
  await expect(page.getByRole("alert")).toContainText("storage settings")
  await expect(page.getByLabel(/Written review/)).toHaveValue("Staff took time to discuss ingredients with me.")
  await expect(page).toHaveURL(/\/places$/)
  await page.evaluate((factory) => Object.defineProperty(window, "indexedDB", { value: factory, configurable: true }), database)
  await page.getByRole("button", { name: "Save review", exact: true }).click()
  await expect(page.getByRole("article")).toContainText("Staff took time to discuss ingredients with me.")
  await database.dispose()
})

test("a narrow review form has no horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto("/#/p/alex-demo/places")
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.getByLabel(/Custom tags/).fill("A".repeat(30))
  await page.getByRole("button", { name: "Add tag", exact: true }).click()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test("reviews a manually added place, then edits and deletes it across reloads", async ({ page }) => {
  // No Google mock: the build has no Maps key, so visitors add the place themselves.
  await page.goto("/#/p/alex-demo/places")
  await page.getByLabel("Place name").fill("Corner Bakery")
  await page.getByLabel(/Address or area/).fill("Queen St W")
  await page.getByRole("button", { name: "Use this place" }).click()
  await expect(page.locator("section[aria-labelledby='review-heading']").getByText("Corner Bakery", { exact: true })).toBeVisible()
  await page.getByRole("group", { name: /Overall rating/ }).getByRole("radio", { name: "3 stars" }).check()
  await page.getByLabel(/Written review/).fill("They kept a separate tray for my order.")
  await page.getByRole("button", { name: "Save review", exact: true }).click()

  await expect(page).toHaveURL(/reviews$/)
  await page.reload()
  const card = page.getByRole("article")
  await expect(card.getByRole("heading", { name: "Corner Bakery" })).toBeVisible()
  await expect(card.getByText("Queen St W")).toBeVisible()
  await expect(card.getByRole("link", { name: "View on Google Maps" })).toHaveCount(0)

  await card.getByRole("button", { name: "Edit" }).click()
  await page.getByLabel(/Written review/).fill("Still careful on a second visit.")
  await page.getByRole("button", { name: "Save changes" }).click()
  // Wait for the saved card before reloading, or the reload can race the IndexedDB write.
  await expect(page.getByRole("article").getByText("Still careful on a second visit.")).toBeVisible()
  await page.reload()
  await expect(page.getByRole("article").getByText("Still careful on a second visit.")).toBeVisible()
  await expect(page.getByRole("article").getByText(/Edited/)).toBeVisible()

  await page.getByRole("article").getByRole("button", { name: "Delete" }).click()
  await page.getByRole("alertdialog", { name: "Delete this review?" }).getByRole("button", { name: "Delete review" }).click()
  // The open dialog hides the page from role queries, so wait for the empty state, not just "no articles".
  await expect(page.getByRole("heading", { name: "Every place has a story" })).toBeVisible()
  await page.reload()
  await expect(page.getByRole("heading", { name: "Every place has a story" })).toBeVisible()
})
