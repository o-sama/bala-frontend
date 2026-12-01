import { medicineCopy } from "@/features/profile/medicine-copy"
import { medicineClasses } from "@/features/profile/medicine-catalogue"
import { normalizeSelection } from "@/features/profile/medicine-selection"
import { translations } from "@/features/profile/translations"
import { ownerCopy } from "../../owner-copy"
import type { OwnerProfileContent } from "../../owner-types"
import { SectionEditor } from "../section-editor"
import { TranslatableField } from "../translatable-field"
import type { EditorProps } from "./editor-props"
import { CheckboxField } from "./fields"
import { useDraft } from "./use-draft"

type MedicineDraft = OwnerProfileContent["medicineAllergies"]

export function MedicinesEditor({ person, language, canEdit }: EditorProps) {
  const copy = ownerCopy[language]
  const { draft, setDraft, dirty, neverSaved, save } = useDraft<MedicineDraft>(person, "medicines", () => person.profile.medicineAllergies)

  return (
    <SectionEditor personId={person.id} title={copy.sections.medicines} language={language} canEdit={canEdit} dirty={dirty} allowUnchangedSave={neverSaved}
      onSave={() => save({ medicineAllergies: normalizeSelection(draft) })}>
      <p className="text-sm text-muted-foreground">{translations[language].medicineAllergyExplanation}</p>
      {medicineClasses.map(({ id }) => {
        const selected = draft.classIds.includes(id)
        const details = draft.details[id] ?? {}
        return (
          <div key={id} className="space-y-3">
            <CheckboxField label={medicineCopy[language].classes[id]} checked={selected} onChange={(on) => setDraft({
              ...draft,
              classIds: on ? [...draft.classIds.filter((entry) => entry !== id), id] : draft.classIds.filter((entry) => entry !== id),
            })} />
            {selected && (
              <div className="space-y-4 border-s-2 border-border ps-4">
                <TranslatableField label={copy.medicines.reaction} uiLanguage={language} value={details.reaction}
                  onChange={(reaction) => setDraft({ ...draft, details: { ...draft.details, [id]: { ...details, reaction } } })} />
                <TranslatableField label={copy.medicines.notes} uiLanguage={language} value={details.notes}
                  onChange={(notes) => setDraft({ ...draft, details: { ...draft.details, [id]: { ...details, notes } } })} />
              </div>
            )}
          </div>
        )
      })}
    </SectionEditor>
  )
}
