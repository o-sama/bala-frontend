import { act, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { resolveTheme, useThemePreference } from "@/app/theme"

type Listener = (event: { matches: boolean }) => void

function mockSystemDark(initial: boolean) {
  const listeners = new Set<Listener>()
  const query = {
    matches: initial,
    addEventListener: (_: string, listener: Listener) => listeners.add(listener),
    removeEventListener: (_: string, listener: Listener) => listeners.delete(listener),
  }
  vi.stubGlobal("matchMedia", vi.fn(() => query))
  return {
    change(matches: boolean) {
      query.matches = matches
      listeners.forEach((listener) => listener({ matches }))
    },
    listenerCount: () => listeners.size,
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
  delete document.documentElement.dataset.theme
})

describe("resolveTheme", () => {
  it("uses the explicit choice, or the system setting for 'system'", () => {
    expect(resolveTheme("light", true)).toBe("light")
    expect(resolveTheme("dark", false)).toBe("dark")
    expect(resolveTheme("system", true)).toBe("dark")
    expect(resolveTheme("system", false)).toBe("light")
  })
})

describe("useThemePreference", () => {
  it("defaults to the system theme and follows system changes", () => {
    const system = mockSystemDark(true)
    const { result } = renderHook(useThemePreference)
    expect(result.current[0]).toBe("system")
    expect(document.documentElement.dataset.theme).toBe("dark")

    act(() => system.change(false))
    expect(document.documentElement.dataset.theme).toBe("light")
  })

  it("remembers an explicit choice and stops following the system", () => {
    const system = mockSystemDark(false)
    const { result, unmount } = renderHook(useThemePreference)
    act(() => result.current[1]("dark"))
    expect(document.documentElement.dataset.theme).toBe("dark")
    expect(system.listenerCount()).toBe(0)

    act(() => system.change(false))
    expect(document.documentElement.dataset.theme).toBe("dark")
    unmount()

    expect(renderHook(useThemePreference).result.current[0]).toBe("dark")
  })

  it("ignores an invalid saved value", () => {
    mockSystemDark(false)
    window.localStorage.setItem("bala.theme", "sepia")
    expect(renderHook(useThemePreference).result.current[0]).toBe("system")
  })
})
