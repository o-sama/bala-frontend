import { medicineAllergies } from "@/features/profile/profile-data"
import { translations } from "@/features/profile/translations"
import { ownerCopy } from "../../owner-copy"
import type { OwnerProfileContent } from "../../owner-types"
import { SectionEditor } from "../section-editor"
import { TranslatableField } from "../translatable-field"
import type { EditorProps } from "./editor-props"
import { CheckboxField } from "./fields"
import { useDraft } from "./use-draft"

type MedicineDraft = Pick<OwnerProfileContent, "medicineAllergyIds" | "medicineAllergyDetails">

export function MedicinesEditor({ person, language, canEdit }: EditorProps) {
  const copy = ownerCopy[language]
  const { draft, setDraft, dirty, neverSaved, save } = useDraft<MedicineDraft>(person, "medicines", () => ({
    medicineAllergyIds: person.profile.medicineAllergyIds,
    medicineAllergyDetails: person.profile.medicineAllergyDetails,
  }))

  return (
    <SectionEditor personId={person.id} title={copy.sections.medicines} language={language} canEdit={canEdit} dirty={dirty} allowUnchangedSave={neverSaved}
      onSave={() => save({
        medicineAllergyIds: draft.medicineAllergyIds,
        // Details are kept only for medicines that are still selected.
        medicineAllergyDetails: Object.fromEntries(Object.entries(draft.medicineAllergyDetails).filter(([id]) => draft.medicineAllergyIds.includes(id as never))),
      })}>
      <p className="text-sm text-muted-foreground">{translations[language].medicineAllergyExplanation}</p>
      {medicineAllergies.map(({ id }) => {
        const selected = draft.medicineAllergyIds.includes(id)
        const details = draft.medicineAllergyDetails[id] ?? {}
        return (
          <div key={id} className="space-y-3">
            <CheckboxField label={translations[language].medicines[id]} checked={selected} onChange={(on) => setDraft({
              ...draft,
              medicineAllergyIds: on ? [...draft.medicineAllergyIds.filter((entry) => entry !== id), id] : draft.medicineAllergyIds.filter((entry) => entry !== id),
            })} />
            {selected && (
              <div className="space-y-4 border-s-2 border-border ps-4">
                <TranslatableField label={copy.medicines.reaction} uiLanguage={language} value={details.reaction}
                  onChange={(reaction) => setDraft({ ...draft, medicineAllergyDetails: { ...draft.medicineAllergyDetails, [id]: { ...details, reaction } } })} />
                <TranslatableField label={copy.medicines.notes} uiLanguage={language} value={details.notes}
                  onChange={(notes) => setDraft({ ...draft, medicineAllergyDetails: { ...draft.medicineAllergyDetails, [id]: { ...details, notes } } })} />
              </div>
            )}
          </div>
        )
      })}
    </SectionEditor>
  )
}
