import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { devAccounts } from "../owner-seed"
import { useOwnerApi } from "../use-owner-api"

/** Development-only stand-in for sign-in, so roles can be exercised before Ory exists. */
export function DevAccountSwitcher({ label }: { label: string }) {
  const { accountId, setAccountId } = useOwnerApi()
  const items = Object.fromEntries(devAccounts.map((account) => [account.id, account.name]))
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-border px-3 py-2 text-xs text-muted-foreground">
      <span>{label}</span>
      <Select items={items} value={accountId} onValueChange={(next) => { if (next) setAccountId(next) }}>
        <SelectTrigger aria-label={label} className="h-8 text-xs"><SelectValue /></SelectTrigger>
        <SelectContent>
          {devAccounts.map((account) => <SelectItem key={account.id} value={account.id}>{account.name}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  )
}
