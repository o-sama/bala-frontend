# Known issues

Minor issues found in code review and deliberately deferred. None blocks current use; each has a
suggested fix. Remove an entry when it is fixed.

## Medicine catalogue (review of 2026-12-01)

| Issue | Where | Suggested fix |
| --- | --- | --- |
| Drug checkboxes locked by a selected whole class don't say why; screen readers hear "checked, dimmed". | `src/features/owner/screens/editors/medicine-class-list.tsx` | Pass a `hint` such as "Covered by whole class". |
| The custom medicine name error isn't linked to its input. | `src/features/owner/screens/editors/medicines-editor.tsx` | Add `aria-invalid` and `aria-describedby` on the input. |
| Unticking and re-ticking a saved class moves it to the end of the list, so the editor shows unsaved changes when nothing changed. | `medicines-editor.tsx` (`toggle`) | Compare normalized selections, or keep catalogue order when adding. |
| Collapsing a group during a search leaves an unexpected set of groups open once the search is cleared. | `medicine-class-list.tsx` | Ignore expansion changes while a search is active. |
| `verified: false` is set per class, not per drug (a file comment covers the drugs). | `src/features/profile/medicine-catalogue.ts` | Add a per-drug flag when clinical review starts tracking drugs individually. |
| The 80-character limit on custom names counts UTF-16 units, so names with combining marks or emoji can be refused early. | `src/features/owner/owner-api.ts`, `medicines-editor.tsx` | Count grapheme clusters (`Intl.Segmenter`); the backend must count the same way. |
| `MedicinesEditor` is about 70 lines, over the 50-line guideline. | `medicines-editor.tsx` | Extract the custom-medicines section into its own component. |

Also outstanding: drug names, translations and Arabic pronunciations need review by a pharmacist or
clinician before real use.

## Owner profile setup (review of 2026-11-30)

| Issue | Where | Suggested fix |
| --- | --- | --- |
| The unsaved-changes guard rewrites browser history when it blocks navigation. | `src/app/navigation-guard.ts` | Restore the previous entry instead of pushing a new one. |
| Revoking access for a partial admin, and invite grant IDs visible to the invitee. | `src/features/owner/owner-api.ts` (sharing) | Settle the rules with the backend design; return only names and roles to invitees. |
| Some failed saves fail silently, and buttons can be pressed twice while a save runs. | Owner editors and sharing screens | Show an error notice; disable the button while pending. |
| Switching between people briefly shows the previous person's data. | Owner profile page | Key screens by person id or clear data while loading. |
| An unsaved-changes prompt sometimes appears when nothing changed. | `use-draft.ts` | Compare normalized drafts. |
| Clearing the name field and saving keeps the old name with no message. | Details editor | Validate and show "Enter a name". |
| Preview of a person you can't access shows a blank page. | Preview screen | Show the not-found notice. |
| "Leave" is offered to admins who aren't the last admin, but the flow is untested. | Sharing screen | Add a test; confirm wording. |
| "Replace band" can half-finish if the second step fails. | Band replace flow | Do it as one API call in the backend. |
| Focus isn't moved to the new page's heading after navigation. | Owner routes | Focus the `h1` on route change. |
