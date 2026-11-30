import { createContext, useContext } from "react"

import type { OwnerApi } from "./owner-api"

export interface OwnerApiContextValue {
  api: OwnerApi
  accountId: string
  setAccountId: (accountId: string) => void
  /** Increments after mutations and account switches so screens re-fetch. */
  version: number
  refresh: () => void
}

export const OwnerApiContext = createContext<OwnerApiContextValue | null>(null)

export function useOwnerApi(): OwnerApiContextValue {
  const value = useContext(OwnerApiContext)
  if (!value) throw new Error("useOwnerApi must be used inside OwnerApiProvider")
  return value
}
