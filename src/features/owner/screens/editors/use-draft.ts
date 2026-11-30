import { useState } from "react"

import type { SectionPatch } from "../../owner-api"
import type { Person, SectionId } from "../../owner-types"
import { useOwnerApi } from "../../use-owner-api"

/** Local editable copy of a section plus a save that sends the patch with the person's version. */
export function useDraft<T>(person: Person, section: SectionId, initial: () => T) {
  const { api, refresh } = useOwnerApi()
  const [baseline] = useState(() => JSON.stringify(initial()))
  const [draft, setDraft] = useState<T>(initial)
  return {
    draft,
    setDraft,
    dirty: JSON.stringify(draft) !== baseline,
    /** First save of a checklist section may confirm "none" without changes. */
    neverSaved: !person.completedSections.includes(section),
    async save(patch: SectionPatch) {
      await api.updateSection(person.id, section, patch, person.version)
      refresh()
    },
  }
}
