import { useId } from "react"

import { Button } from "@/components/ui/button"
import { ownerCopy } from "../../owner-copy"
import { SectionEditor } from "../section-editor"
import type { EditorProps } from "./editor-props"
import { TextField } from "./fields"
import { useDraft } from "./use-draft"

export function DetailsEditor({ person, language, canEdit }: EditorProps) {
  const copy = ownerCopy[language]
  const id = useId()
  const { draft, setDraft, dirty, save } = useDraft(person, "details", () => ({
    fullName: person.fullName, firstName: person.firstName, dateOfBirth: person.dateOfBirth ?? "",
  }))
  // Local calendar date: an ISO (UTC) date would allow tomorrow in the evening in the Americas.
  const now = new Date()
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`

  return (
    <SectionEditor personId={person.id} title={copy.sections.details} language={language} canEdit={canEdit} dirty={dirty}
      onSave={() => save({ fullName: draft.fullName, firstName: draft.firstName, dateOfBirth: draft.dateOfBirth || null })}>
      <TextField id={`${id}-full`} label={copy.details.fullName} value={draft.fullName} autoComplete="name" maxLength={120} onChange={(fullName) => setDraft({ ...draft, fullName })} />
      <TextField id={`${id}-first`} label={copy.details.firstName} hint={copy.details.firstNameHint} value={draft.firstName} maxLength={60} onChange={(firstName) => setDraft({ ...draft, firstName })} />
      <div className="space-y-1.5">
        <label htmlFor={`${id}-dob`} className="block text-sm font-semibold">{copy.details.dateOfBirth}</label>
        <div className="flex flex-wrap items-center gap-2">
          <input id={`${id}-dob`} type="date" max={today} className="review-input w-auto" aria-describedby={`${id}-dob-note`} value={draft.dateOfBirth} onChange={(event) => setDraft({ ...draft, dateOfBirth: event.target.value })} />
          {draft.dateOfBirth && <Button type="button" variant="ghost" size="sm" onClick={() => setDraft({ ...draft, dateOfBirth: "" })}>{copy.details.removeDate}</Button>}
        </div>
        <p id={`${id}-dob-note`} className="text-xs text-muted-foreground">{copy.details.dateOfBirthNote}</p>
      </div>
    </SectionEditor>
  )
}
