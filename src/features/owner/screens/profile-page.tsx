import type { SupportedLanguage } from "@/features/profile/translations"
import { buildOwnerHash } from "../owner-routes"
import { ownerCopy } from "../owner-copy"
import type { Person } from "../owner-types"

interface ProfilePageProps {
  person: Person
  language: SupportedLanguage
  /** True when this is the only person the account manages (single-adult case). */
  isOnlyPerson: boolean
}

export function ProfilePage({ person, language, isOnlyPerson }: ProfilePageProps) {
  const copy = ownerCopy[language]
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight" dir="auto">{person.fullName}</h1>
      {isOnlyPerson && (
        <a href={buildOwnerHash({ name: "addPerson" })} className="inline-block text-sm font-semibold text-primary underline-offset-4 hover:underline">
          {copy.manageSomeoneElse}
        </a>
      )}
    </div>
  )
}
