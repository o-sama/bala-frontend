import { useId, useState } from "react"

import { ownerCopy } from "../../owner-copy"
import type { OwnerEmergencyInfo } from "../../owner-types"
import { SectionEditor } from "../section-editor"
import { TranslatableField } from "../translatable-field"
import type { EditorProps } from "./editor-props"
import { CheckboxField, TextField } from "./fields"
import { useDraft } from "./use-draft"

const clean = (value: string | undefined) => value?.trim() || undefined

export function EmergencyEditor({ person, language, canEdit }: EditorProps) {
  const copy = ownerCopy[language]
  const id = useId()
  const { draft, setDraft, dirty, neverSaved, save } = useDraft<OwnerEmergencyInfo>(person, "emergency", () => person.profile.emergencyInfo)
  const [urlError, setUrlError] = useState<string | undefined>()

  async function submit(): Promise<void | false> {
    const url = clean(draft.actionPlanUrl)
    if (url && !/^https:\/\/\S+$/i.test(url)) {
      setUrlError(copy.emergency.invalidUrl)
      return false
    }
    setUrlError(undefined)
    await save({
      emergencyInfo: {
        carriesEpinephrine: draft.carriesEpinephrine,
        epinephrineLocation: draft.carriesEpinephrine ? draft.epinephrineLocation : undefined,
        contactName: clean(draft.contactName),
        contactPhone: clean(draft.contactPhone),
        actionPlanUrl: url,
      },
    })
  }

  return (
    <SectionEditor personId={person.id} title={copy.sections.emergency} language={language} canEdit={canEdit} dirty={dirty} allowUnchangedSave={neverSaved} onSave={submit}>
      <CheckboxField label={copy.emergency.carriesEpinephrine} checked={draft.carriesEpinephrine} onChange={(carriesEpinephrine) => setDraft({ ...draft, carriesEpinephrine })} />
      {draft.carriesEpinephrine && (
        <TranslatableField label={copy.emergency.location} uiLanguage={language} value={draft.epinephrineLocation} onChange={(epinephrineLocation) => setDraft({ ...draft, epinephrineLocation })} />
      )}
      <TextField id={`${id}-name`} label={copy.emergency.contactName} value={draft.contactName ?? ""} maxLength={120} onChange={(contactName) => setDraft({ ...draft, contactName })} />
      <TextField id={`${id}-phone`} type="tel" label={copy.emergency.contactPhone} value={draft.contactPhone ?? ""} maxLength={40} autoComplete="tel" onChange={(contactPhone) => setDraft({ ...draft, contactPhone })} />
      <TextField id={`${id}-plan`} type="url" label={copy.emergency.carePlan} value={draft.actionPlanUrl ?? ""} maxLength={500} error={urlError} onChange={(actionPlanUrl) => setDraft({ ...draft, actionPlanUrl })} />
    </SectionEditor>
  )
}
