# Medicine Catalogue Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the single-entry medicine list with 12 classes of member drugs, whole-class or specific selection, and custom medicines, across public, staff and owner views.

**Architecture:** A catalogue module plus pure selection helpers define one `MedicineSelection` shape, used with owner-written text (`LocalizedText`) in the owner model and with public text (`LocalizedProfileText`) in `PublicProfile`. The only existing profiles (bundled demo and Talia) are converted in place — no runtime migration. Views render from `selectionEntries()`.

**Tech Stack:** React 19 + TypeScript, Vitest + Testing Library, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-01-backend-reviews-medicines-design.md` (Project 1)

## Global Constraints

- Classes and members exactly as the spec's catalogue table (ids verbatim).
- Every class and drug name exists in en, fr, es, ar, tr; Arabic speech pronunciation may fall back to the Arabic name.
- Catalogue entries carry `verified: false`; the catalogue file header states names are unverified until clinician review.
- Selecting a whole class removes that class's individually selected drugs.
- Custom medicine names: `LocalizedText`, 1–80 characters, no duplicates of catalogue names in the UI language.
- Booking summary keeps excluding medicine information.
- Public views keep the "Medicinal allergies" tab only when at least one class, drug or custom medicine is selected.

## Review Focus

1. **Class covers its drugs:** a profile with a whole class and one of its members saved through any path shows the class once, never the member separately. Pinned in Task 1 (`normalizeSelection`) and Task 4 (editor).
2. **Converted demo data:** the demo profile's former penicillin allergy renders as "Penicillins — whole class" with its recorded reaction and notes. Pinned in Task 2.
3. **Details follow selection:** unselecting a class/drug/custom medicine drops its reaction/notes on save, and selecting a whole class keeps details entered for that class. Pinned in Task 4.
4. **Custom only:** a profile with only a custom medicine still shows the medicine tab and the staff medicine view. Pinned in Task 2.
5. **Untranslated custom names** show the original-language marker on public and staff views. Pinned in Task 2.

---

## File Structure

```
src/features/profile/medicine-catalogue.ts   classes, members, ids, verified flags
src/features/profile/medicine-selection.ts   MedicineSelection type + helpers (normalize, entries, empty)
src/features/profile/medicine-copy.ts        names per language, Arabic speech, whole-class/includes phrases, editor strings
```

Modified: `profile-data.ts` (PublicProfile, demo data, remove `MedicineAllergyId`/`medicineAllergies`/`getSelectedMedicineAllergies`), `translations.ts` (remove `medicines`, `medicineDetails`, `drugFamily`, `alsoKnownAs`), `spoken-translations.ts`, `profile-speech-text.ts`, `medicine-allergy-section.tsx`, `staff-medicine-allergy-board.tsx`, `medicine-profile-details.tsx`, `public-profile-page.tsx`, `staff-view-page.tsx`, owner `owner-types.ts`, `person-defaults.ts`, `public-projection.ts`, `profile-summaries.ts`, `screens/editors/medicines-editor.tsx`, README, ARCHITECTURE.

---

### Task 1: Catalogue, copy and selection helpers

**Files:** Create the three files above. Test: `src/features/profile/medicine-selection.test.ts`, `src/features/profile/medicine-copy.test.ts`.

**Interfaces — Produces:**
- `type MedicineClassId` (12 ids), `type MedicineId` (all member ids), `interface MedicineClass { id: MedicineClassId; memberIds: MedicineId[]; verified: boolean }`, `const medicineClasses: MedicineClass[]` (spec order), `classOf(drugId: MedicineId): MedicineClassId`.
- `interface MedicineSelection<T> { classIds: MedicineClassId[]; drugIds: MedicineId[]; custom: { id: string; name: T }[]; details: Record<string, { reaction?: T; notes?: T }> }`; `emptyMedicineSelection<T>(): MedicineSelection<T>`.
- `normalizeSelection<T>(selection): MedicineSelection<T>` — drops drug ids whose class is selected; drops details whose key is not a selected class, drug or custom id; dedupes.
- `isEmptySelection(selection): boolean`.
- `type MedicineEntry<T> = { kind: "class"; id: MedicineClassId; memberIds: MedicineId[] } | { kind: "drug"; id: MedicineId; classId: MedicineClassId } | { kind: "custom"; id: string; name: T }`; `selectionEntries<T>(selection): MedicineEntry<T>[]` — classes in catalogue order, then drugs in catalogue order, then custom in entry order.
- `medicineCopy: Record<SupportedLanguage, { classes: Record<MedicineClassId, string>; drugs: Record<MedicineId, string>; wholeClass: (className: string) => string; includes: (names: string) => string; editor: { wholeClass: string; otherMedicines: string; customLabel: string; addCustom: string; remove: (name: string) => string; customExists: string; customLength: string; search: string; noMatches: string } }>`; `medicineSpeech: Partial<Record<MedicineClassId | MedicineId, string>>` (Arabic pronunciations).

- [ ] **Step 1: Write failing tests:**
  - `medicineClasses.map(c => c.id)` equals the 12 spec ids in order; every class has ≥ 1 member; every member id appears in exactly one class; every entry has `verified === false`.
  - `normalizeSelection({ classIds: ["penicillins"], drugIds: ["amoxicillin", "ibuprofen"], custom: [], details: { amoxicillin: {…}, penicillins: {…}, gone: {…} } })` → `drugIds: ["ibuprofen"]`, details keys `["penicillins"]`.
  - `selectionEntries` orders classes, then drugs, then custom; a class entry carries its `memberIds`.
  - copy test: for each language, every class and drug id has a non-empty name; key sets match English.
- [ ] **Step 2: Run** `npx vitest run src/features/profile/medicine-selection.test.ts src/features/profile/medicine-copy.test.ts` — expect FAIL (modules missing).
- [ ] **Step 3: Implement** the three modules. Translations are written for all five languages; the catalogue header comment reads: "Drug names and pronunciations are unverified until reviewed by a pharmacist or clinician."
- [ ] **Step 4: Run** the tests — expect PASS; `npm run typecheck` clean.
- [ ] **Step 5: Commit** `feat(medicines): add medicine class catalogue and selection helpers`

### Task 2: Public and staff views use the new selection

**Files:** Modify `profile-data.ts`, `translations.ts`, `spoken-translations.ts`, `profile-speech-text.ts`, `medicine-allergy-section.tsx`, `staff-medicine-allergy-board.tsx`, `medicine-profile-details.tsx`, `public-profile-page.tsx`, `staff-view-page.tsx`. Tests: `profile-pages.test.tsx`, `profile-speech-text.test.ts`, `profile-data.test.ts`.

**Interfaces:**
- Consumes: Task 1 types and helpers.
- Produces: `PublicProfile.medicineAllergies?: MedicineSelection<LocalizedProfileText>` replacing `medicineAllergyIds` and `medicineAllergyDetails`; `hasMedicineAllergies(profile: PublicProfile): boolean`.

- [ ] **Step 1: Update/write failing tests:**
  - demo profile (penicillin converted to the class) visitor medicine tab shows "Penicillins — whole class" and an includes line containing "Amoxicillin", with "Hives and itching" as the recorded reaction.
  - a profile with `classIds: []`, `drugIds: ["ibuprofen"]` shows "Ibuprofen" under the NSAIDs label.
  - a profile with only `custom: [{ id: "c1", name: { fr: "Métamizole" } }]` shows the medicine tab; in `en` the custom name shows "Written in Français".
  - staff medicine view (section "medicine") lists the same entries and keeps "Medicinal allergy — do not administer".
  - speech text for the medicine section in `ar` uses `medicineSpeech` when present.
  - booking summary for the demo profile still contains no medicine names.
- [ ] **Step 2: Run** the three test files — expect FAIL.
- [ ] **Step 3: Implement.** Convert the demo profile in place (`classIds: ["penicillins"]`, details keyed `penicillins`); Talia has no medicines. Remove `MedicineAllergyId`, `medicineAllergies`, `getSelectedMedicineAllergies`, and the `medicines`/`medicineDetails`/`drugFamily`/`alsoKnownAs` copy.
- [ ] **Step 4: Run** `npx vitest run` and `npm run build && npm run test:e2e` — expect PASS (update e2e expectations that read the old penicillin labels).
- [ ] **Step 5: Commit** `feat(medicines): show medicine classes, drugs and custom medicines on public and staff views`

### Task 3: Owner model, projection and summaries

**Files:** Modify `owner-types.ts`, `person-defaults.ts`, `public-projection.ts`, `profile-summaries.ts`, `owner-api.ts`. Tests: `owner-domain.test.ts`, `owner-api.test.ts`.

**Interfaces:**
- Consumes: Task 1 helpers.
- Produces: `OwnerProfileContent.medicineAllergies: MedicineSelection<LocalizedText>` replacing `medicineAllergyIds`/`medicineAllergyDetails`; `toPublicProfile` maps the selection with `LocalizedText → LocalizedProfileText`.

- [ ] **Step 1: Write failing tests:**
  - `toPublicProfile` maps a custom medicine `{ original: "fr", values: { fr: "X" } }` to `{ fr: "X" }` and normalizes the selection.
  - summary for `medicines` lists "Penicillins (whole class), Ibuprofen, Métamizole"-style text (class names suffixed with the whole-class phrase, then drugs, then custom originals).
  - `updateSection(id, "medicines", { medicineAllergies: … })` stores the normalized selection.
- [ ] **Step 2: Run** the owner tests — expect FAIL.
- [ ] **Step 3: Implement.** No read-time migration: only the new shape exists.
- [ ] **Step 4: Run** `npx vitest run src/features/owner` — expect PASS.
- [ ] **Step 5: Commit** `feat(medicines): move owner profiles to the medicine selection model`

### Task 4: Medicines editor

**Files:** Modify `screens/editors/medicines-editor.tsx`. Test: `screens/editors.test.tsx` (replace the medicine test).

**Interfaces:**
- Consumes: `medicineClasses`, `medicineCopy`, `normalizeSelection`, `TranslatableField`, `CheckboxField`, `Accordion`.

- [ ] **Step 1: Write failing tests:**
  - open Penicillins, tick "Whole class": member checkboxes become checked and disabled; add reaction "Hives"; save → `classIds: ["penicillins"]`, `drugIds: []`, `details.penicillins.reaction.values.en === "Hives"`.
  - tick Ibuprofen only under NSAIDs → `drugIds: ["ibuprofen"]`.
  - add custom "Metamizole" → `custom` entry with `original: "en"`; adding "ibuprofen" (any case) as custom shows the duplicate message.
  - untick a class after entering its reaction → saved `details` has no key for it.
  - search "amox" shows only the Penicillins class with Amoxicillin.
- [ ] **Step 2: Run** `npx vitest run src/features/owner/screens/editors.test.tsx` — expect FAIL.
- [ ] **Step 3: Implement** with the foods editor's layout: search, class accordion (classes with selections expanded), "Whole class" checkbox first in each class, members, then "Other medicines" (custom chips + add input), then a details block (reaction/notes `TranslatableField`) for each selected entry in `selectionEntries` order. Save sends `normalizeSelection(draft)`.
- [ ] **Step 4: Run** editor tests and `npx vitest run` — expect PASS.
- [ ] **Step 5: Commit** `feat(medicines): add class-based medicines editor with custom medicines`

### Task 5: End-to-end and docs

**Files:** Modify `e2e/owner.spec.ts`, `README.md`, `docs/ARCHITECTURE.md`.

- [ ] **Step 1: Add e2e:** owner selects whole Penicillins + custom "Metamizole" → Preview → Medicinal allergies tab shows "Penicillins — whole class" and "Metamizole"; Arabic staff view of the demo profile shows the class name without horizontal overflow at 360px.
- [ ] **Step 2: Run** `npm run build && npm run test:e2e` — expect all PASS.
- [ ] **Step 3: Update docs:** README implemented list (medicine classes, whole-class selection, custom medicines; names unverified pending clinical review); ARCHITECTURE data model replaces `profile_medicines` with `profile_medicine_classes(profile_id, class_id)`, `profile_medicine_drugs(profile_id, drug_id)`, `custom_medicines(id, profile_id, name jsonb)`, `medicine_details(profile_id, key, reaction jsonb, notes jsonb)`.
- [ ] **Step 4: Verify** `npm run typecheck && npm run lint && npm test && npm run test:e2e`.
- [ ] **Step 5: Commit** `test(medicines): add medicine e2e flows and update docs`
