import type { SupportedLanguage } from "@/features/profile/translations"
import type { Person } from "../../owner-types"

export interface EditorProps {
  person: Person
  language: SupportedLanguage
  canEdit: boolean
}
