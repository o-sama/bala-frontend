import { Notice } from "@/components/bala/notice"
import { ownerCopy } from "../../owner-copy"
import type { Visibility } from "../../owner-types"
import { SectionEditor } from "../section-editor"
import type { EditorProps } from "./editor-props"
import { CheckboxField, RadioField } from "./fields"
import { useDraft } from "./use-draft"

export function VisibilityEditor({ person, language, canEdit }: EditorProps) {
  const copy = ownerCopy[language].visibility
  const owner = ownerCopy[language]
  const { draft, setDraft, dirty, save } = useDraft<Visibility>(person, "visibility", () => person.visibility)
  const set = <K extends keyof Visibility>(key: K, value: Visibility[K]) => setDraft({ ...draft, [key]: value })

  return (
    <SectionEditor personId={person.id} title={owner.sections.visibility} language={language} canEdit={canEdit} dirty={dirty} onSave={() => save(draft)}>
      <Notice emphasis="soft" role="note">{copy.alwaysPublic}</Notice>
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-semibold">{copy.nameLabel}</legend>
        <RadioField name="name-display" label={owner.fullName} checked={draft.nameDisplay === "full"} onChange={() => set("nameDisplay", "full")} />
        <RadioField name="name-display" label={owner.firstNameOnly} checked={draft.nameDisplay === "first"} onChange={() => set("nameDisplay", "first")} />
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-semibold">{copy.birthLabel}</legend>
        {person.dateOfBirth ? (
          <>
            <RadioField name="birth-display" label={copy.birthHidden} checked={draft.birthDisplay === "hidden"} onChange={() => set("birthDisplay", "hidden")} />
            <RadioField name="birth-display" label={copy.birthAge} checked={draft.birthDisplay === "age"} onChange={() => set("birthDisplay", "age")} />
            <RadioField name="birth-display" label={copy.birthDate} checked={draft.birthDisplay === "date"} onChange={() => set("birthDisplay", "date")} />
          </>
        ) : (
          <p className="text-sm text-muted-foreground">{copy.birthNeedsDate}</p>
        )}
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-semibold">{copy.emergencyLabel}</legend>
        <CheckboxField label={copy.showLocation} checked={draft.showEpinephrineLocation} onChange={(on) => set("showEpinephrineLocation", on)} />
        <CheckboxField label={copy.showContactName} checked={draft.showContactName} onChange={(on) => set("showContactName", on)} />
        <CheckboxField label={copy.showContactPhone} checked={draft.showContactPhone} onChange={(on) => set("showContactPhone", on)} />
        <CheckboxField label={copy.showCarePlan} checked={draft.showCarePlan} onChange={(on) => set("showCarePlan", on)} />
      </fieldset>
    </SectionEditor>
  )
}
