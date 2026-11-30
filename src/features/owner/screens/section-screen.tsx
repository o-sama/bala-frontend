import type { SupportedLanguage } from "@/features/profile/translations"
import type { Person, SectionId } from "../owner-types"
import { can } from "../permissions"
import { MedicinesEditor } from "./editors/medicines-editor"
import { DetailsEditor } from "./editors/details-editor"
import { EmergencyEditor } from "./editors/emergency-editor"
import { FoodsEditor } from "./editors/foods-editor"
import { SensitivitiesEditor, StrictNeedsEditor } from "./editors/catalogue-editors"
import { VisibilityEditor } from "./editors/visibility-editor"

const editors = {
  details: DetailsEditor,
  foods: FoodsEditor,
  "strict-needs": StrictNeedsEditor,
  sensitivities: SensitivitiesEditor,
  medicines: MedicinesEditor,
  emergency: EmergencyEditor,
  visibility: VisibilityEditor,
} satisfies Record<SectionId, unknown>

/** Picks the editor for a section; permissions come from the account's role on this person. */
export function SectionScreen({ person, section, language }: { person: Person; section: SectionId; language: SupportedLanguage }) {
  const Editor = editors[section]
  const canEdit = can(person.myRole, section === "visibility" ? "editVisibility" : "editContent")
  // Keyed by version so a saved person re-initialises the draft.
  return <Editor key={`${person.id}:${person.version}`} person={person} language={language} canEdit={canEdit} />
}
