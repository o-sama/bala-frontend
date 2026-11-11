import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

beforeEach(() => {
  vi.resetModules()
  vi.stubEnv("VITE_GOOGLE_MAPS_API_KEY", "test-browser-key")
})

afterEach(() => {
  document.querySelectorAll('script[src*="maps.googleapis.com"]').forEach((script) => script.remove())
  delete window.google
  delete window.__balaMapsReady
  delete window.gm_authFailure
  vi.unstubAllEnvs()
  vi.useRealTimers()
})

function finishLoading() {
  const maps = { places: {}, marker: {} }
  Object.assign(window, { google: { maps } })
  window.__balaMapsReady?.()
  return maps
}

describe("Google Maps loader", () => {
  it("does not attempt network access without configuration", async () => {
    vi.stubEnv("VITE_GOOGLE_MAPS_API_KEY", "")
    const { loadGoogleMaps, hasMapsConfiguration } = await import("./google-maps")
    expect(hasMapsConfiguration()).toBe(false)
    await expect(loadGoogleMaps()).rejects.toThrow("not connected")
    expect(document.querySelector('script[src*="maps.googleapis.com"]')).toBeNull()
  })

  it("shares a single SDK request across consumers and waits for Google's callback", async () => {
    const { loadGoogleMaps } = await import("./google-maps")
    const first = loadGoogleMaps()
    expect(loadGoogleMaps()).toBe(first)
    expect(document.querySelectorAll('script[src*="maps.googleapis.com"]')).toHaveLength(1)
    const maps = finishLoading()
    await expect(first).resolves.toBe(maps)
    await expect(loadGoogleMaps()).resolves.toBe(maps)
  })

  it("cleans up failed scripts and permits another request", async () => {
    const { loadGoogleMaps } = await import("./google-maps")
    const first = loadGoogleMaps()
    document.querySelector('script[src*="maps.googleapis.com"]')!.dispatchEvent(new Event("error"))
    await expect(first).rejects.toThrow("could not load")
    expect(document.querySelector('script[src*="maps.googleapis.com"]')).toBeNull()
    const retry = loadGoogleMaps()
    const maps = finishLoading()
    await expect(retry).resolves.toBe(maps)
  })

  it("reports a timeout instead of leaving the map loading forever", async () => {
    vi.useFakeTimers()
    const { loadGoogleMaps } = await import("./google-maps")
    const rejection = expect(loadGoogleMaps()).rejects.toThrow("could not load")
    await vi.advanceTimersByTimeAsync(15000)
    await rejection
    expect(document.querySelector('script[src*="maps.googleapis.com"]')).toBeNull()
  })
})
