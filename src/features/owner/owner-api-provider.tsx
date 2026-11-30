import { useMemo, useState, type ReactNode } from "react"

import { readPreference, writePreference } from "@/app/viewer-preferences"
import { createLocalOwnerApi, type OwnerApi } from "./owner-api"
import { devAccounts } from "./owner-seed"
import { indexedDbStore } from "./owner-store"
import { OwnerApiContext } from "./use-owner-api"

const ACCOUNT_KEY = "bala.devAccount"

/** Lets the API read the signed-in account at call time without React re-creating the API. */
class AccountHolder {
  private id: string
  constructor(id: string) { this.id = id }
  get() { return this.id }
  set(id: string) { this.id = id }
}

interface OwnerApiProviderProps {
  children: ReactNode
  /** Injected in tests; defaults to the local stand-in over IndexedDB. */
  api?: OwnerApi
  accountId?: string
  onAccountChange?: (accountId: string) => void
}

/** Supplies the owner API and the signed-in account. Until Ory exists the account is a local stand-in. */
export function OwnerApiProvider({ children, api: injectedApi, accountId: initialAccountId, onAccountChange }: OwnerApiProviderProps) {
  const [accountId, setAccountIdState] = useState(() => initialAccountId ?? readPreference(ACCOUNT_KEY) ?? devAccounts[0].id)
  const [version, setVersion] = useState(0)
  // The API reads the account at call time; this holder is updated by setAccountId, never during render.
  const [accountHolder] = useState(() => new AccountHolder(accountId))
  const [defaultApi] = useState(() => createLocalOwnerApi(indexedDbStore(), () => accountHolder.get()))
  const api = injectedApi ?? defaultApi

  const value = useMemo(() => ({
    api,
    accountId,
    version,
    refresh: () => setVersion((current) => current + 1),
    setAccountId: (next: string) => {
      accountHolder.set(next)
      setAccountIdState(next)
      writePreference(ACCOUNT_KEY, next)
      onAccountChange?.(next)
      setVersion((current) => current + 1)
    },
  }), [api, accountId, version, onAccountChange, accountHolder])

  return <OwnerApiContext.Provider value={value}>{children}</OwnerApiContext.Provider>
}
