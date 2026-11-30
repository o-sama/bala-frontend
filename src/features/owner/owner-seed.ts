export interface Account {
  id: string
  name: string
  email: string
}

/** Stand-in accounts until Ory exists; switchable in development builds only. */
export const devAccounts: Account[] = [
  { id: "acct-alex", name: "Alex Morgan", email: "alex@example.com" },
  { id: "acct-jordan", name: "Jordan Morgan", email: "jordan@example.com" },
  { id: "acct-rosa", name: "Rosa Diaz", email: "rosa@example.com" },
]

/** Unclaimed bands as a provisioning batch would create them: opaque IDs plus one-time activation codes. */
export const seedBands: { id: string; code: string }[] = [
  { id: "Kq7vN2xLp9TmRz4bWc8sJd", code: "BALA-7Q4K-M2PX" },
  { id: "Hf3uYa6GnE1rVk9oQz5tLm", code: "BALA-3HF8-WN6R" },
  { id: "Zp8cTq2WsB7xJd4mNv6yKa", code: "BALA-9ZPC-T4QJ" },
  { id: "Rm5kLw9VaH2qCx7nTe3uBy", code: "BALA-5RMK-L9VA" },
]
