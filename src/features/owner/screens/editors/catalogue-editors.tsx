import { translations } from "@/features/profile/translations"
import { dietaryConditions, sensitivities } from "@/features/profile/profile-data"
import type { DietaryConditionId, SensitivityId } from "@/features/profile/profile-data"
import { ownerCopy } from "../../owner-copy"
import { SectionEditor } from "../section-editor"
import type { EditorProps } from "./editor-props"
import { CheckboxField } from "./fields"
import { useDraft } from "./use-draft"

function toggle<T>(list: T[], item: T, on: boolean): T[] {
  return on ? [...list.filter((entry) => entry !== item), item] : list.filter((entry) => entry !== item)
}

export function StrictNeedsEditor({ person, language, canEdit }: EditorProps) {
  const { draft, setDraft, dirty, neverSaved, save } = useDraft<DietaryConditionId[]>(person, "strict-needs", () => person.profile.dietaryConditionIds)
  return (
    <SectionEditor personId={person.id} title={ownerCopy[language].sections["strict-needs"]} language={language} canEdit={canEdit} dirty={dirty} allowUnchangedSave={neverSaved}
      onSave={() => save({ dietaryConditionIds: draft })}>
      {dietaryConditions.map(({ id }) => (
        <CheckboxField key={id} label={translations[language].dietaryConditions[id]} hint={translations[language].celiacAvoidanceInstruction}
          checked={draft.includes(id)} onChange={(on) => setDraft(toggle(draft, id, on))} />
      ))}
    </SectionEditor>
  )
}

export function SensitivitiesEditor({ person, language, canEdit }: EditorProps) {
  const { draft, setDraft, dirty, neverSaved, save } = useDraft<SensitivityId[]>(person, "sensitivities", () => person.profile.sensitivityIds)
  return (
    <SectionEditor personId={person.id} title={ownerCopy[language].sections.sensitivities} language={language} canEdit={canEdit} dirty={dirty} allowUnchangedSave={neverSaved}
      onSave={() => save({ sensitivityIds: draft })}>
      <p className="text-sm text-muted-foreground">{translations[language].sensitivityExplanation}</p>
      {sensitivities.map(({ id }) => (
        <CheckboxField key={id} label={translations[language].sensitivities[id]} checked={draft.includes(id)} onChange={(on) => setDraft(toggle(draft, id, on))} />
      ))}
    </SectionEditor>
  )
}
