# Owner Profile Setup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Owner-facing screens to create, edit, preview, share and attach bands to profiles for one or several people, ahead of the Go backend.

**Architecture:** A new `src/features/owner/` feature. Pure domain logic (types, permissions, public projection) sits under an `OwnerApi` interface shaped like the planned `/v1/me/...` endpoints; a local stand-in implements it over a small `OwnerStore` (IndexedDB in the browser, in-memory in tests). Screens consume only `OwnerApi`. Public and staff views consume a `PublicProfile` produced by `toPublicProfile`.

**Tech Stack:** React 19 + TypeScript, Vite, Tailwind v4, Base UI primitives (`src/components/ui`), Bala components (`src/components/bala`), Vitest + Testing Library, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-30-owner-profile-setup-design.md`

## Global Constraints

- All user-facing strings in en, fr, es, ar (RTL), tr; French uses narrow no-break spaces before `?!:;` and inside « ».
- Everything works in light and dark themes; reuse existing tokens, `IconTile`, `Badge`, `Notice`, `AccentCard`, `Button`/`buttonVariants`, `AlertDialog`, `Select`, `Checkbox`, `Accordion`.
- Owner area routes are reachable only when `featureFlags.ownerSetup` is true (`VITE_ENABLE_OWNER_SETUP=true`).
- Roles are per person: `viewer` < `editor` < `admin`, stored on the account↔person membership (never encoded in routes); every person always has ≥ 1 admin.
- Date of birth is opt-in; `birthDisplay` defaults to `"hidden"`. With `"age"`, the public projection contains the age only, never the date.
- Health data is saved only on explicit **Save**; leaving an editor with unsaved changes asks for confirmation.
- The dev "Signed in as" switcher must not render in production builds (`import.meta.env.PROD`).
- No new runtime dependencies.

## Review Focus

1. **Birthdays:** age on the day before, on, and after a birthday, and for 29 February births in non-leap years (age increments on 1 March). Covered in Task 1.
2. **Last admin:** demoting, removing or leaving as the only admin of a person is rejected, including through invite acceptance. Covered in Task 3.
3. **Role enforced, not route-based:** every role uses the same addresses; roles live on the account↔person membership and are checked on every action. A viewer who opens an edit link directly (bookmark, shared link) gets a read-only view, and the API rejects any edit with `forbidden`. Covered in Task 3 and Task 7.
4. **Wrong or reused activation code:** rejected with the same error; a claimed band cannot be claimed again. Covered in Task 3 and Task 9.
5. **Unsaved changes on back button:** hash navigation away from a dirty editor shows the confirmation and stays put on Cancel. Covered in Task 6.

---

## File Structure

```
src/features/owner/
  owner-types.ts            Person, OwnerProfileContent, LocalizedText, Visibility, Band, Member, Invite, Role, SectionId
  public-projection.ts      toPublicProfile(person, today) and age calculation
  permissions.ts            can(role, action), Action union
  person-defaults.ts        createPersonContent(relationship), defaultVisibility(relationship), isSectionComplete
  owner-store.ts            OwnerStore interface + memoryStore() + indexedDbStore()
  owner-api.ts              OwnerApi interface, OwnerApiError, createLocalOwnerApi(store, accountId)
  owner-seed.ts             dev accounts and unclaimed bands with codes
  owner-copy.ts             OwnerCopy for 5 languages
  use-owner-api.ts          React context/provider + useOwnerApi(), current-account state, dev switcher
  use-unsaved-guard.ts      useUnsavedGuard(dirty)
  screens/
    owner-home.tsx          #/me: first run, people list, or single profile
    who-will-wear.tsx       relationship + name step (first run and Add a person)
    people-list.tsx
    profile-page.tsx        section cards, checklist, bands card, shared-with card
    section-editor.tsx      shared editor shell (heading, Save/Cancel, read-only for viewers)
    editors/details-editor.tsx, foods-editor.tsx, strict-needs-editor.tsx,
            sensitivities-editor.tsx, medicines-editor.tsx, emergency-editor.tsx, visibility-editor.tsx
    translatable-field.tsx  text input + "Add translation" per language
    profile-preview.tsx
    band-route.tsx          #/b/{bandId} and #/b/{bandId}/claim
    claim-band-form.tsx     code (+ band ID in fallback), choose/create person
    sharing-card.tsx, invite-page.tsx, accept-invite-page.tsx
    dev-account-switcher.tsx
```

Modified: `src/app/use-hash-route.ts`, `src/app/app.tsx`, `src/features/profile/profile-data.ts` (`PublicProfile.birth`), `src/features/profile/profile-band.tsx` (birth line), public/staff pages (pass birth), `src/features/profile/localized-profile-text.ts` + renderers (original-language marker), `src/features/profile/translations.ts` (marker copy), `docs/ARCHITECTURE.md`, `README.md`. Deleted: `src/features/profile/owner-profile-page.tsx` (+ its test), `src/app/use-owner-draft.ts` (+ test).

---

### Task 1: Owner domain model and public projection

**Files:**
- Create: `src/features/owner/owner-types.ts`, `public-projection.ts`, `permissions.ts`, `person-defaults.ts`
- Modify: `src/features/profile/profile-data.ts` (add `birth?` to `PublicProfile`)
- Test: `src/features/owner/owner-domain.test.ts`

**Interfaces:**
- Produces:
  - Types exactly as in the spec's "Data model" section, plus `type SectionId = "details" | "foods" | "strict-needs" | "sensitivities" | "medicines" | "emergency" | "visibility"` and `const checklistSections: SectionId[] = ["foods", "strict-needs", "sensitivities", "medicines", "emergency"]`.
  - `PublicProfile.birth?: { display: "age"; age: number } | { display: "date"; date: string }`.
  - `ageOn(dateOfBirth: string, today: Date): number`
  - `toPublicProfile(person: Person, today: Date): PublicProfile` — `id` = person id; `fullName` = first name when `nameDisplay === "first"`; free text `LocalizedText.values` → `LocalizedProfileText`; `epinephrineLocation` = original-language text, `epinephrineLocationTranslations` = values; hidden emergency fields omitted; `emergencyInfo` omitted when nothing visible remains; `birth` per `birthDisplay` (absent when hidden or no date); `updatedAt` = `person.updatedAt` date part.
  - `type Action = "view" | "editContent" | "editVisibility" | "manageBands" | "manageSharing" | "deletePerson"`; `can(role: Role, action: Action): boolean` per the spec's permissions table.
  - `defaultVisibility(relationship): Visibility` per the spec's privacy defaults table; `emptyProfileContent(): OwnerProfileContent`; `isChecklistComplete(person): boolean`.

- [ ] **Step 1: Write failing tests** in `owner-domain.test.ts`:
  - `ageOn("2018-06-15", new Date(2026, 5, 14)) === 7`, `(…, 5, 15) === 8`, `ageOn("2016-02-29", new Date(2026, 1, 28)) === 9`, `(…, 2, 1) === 10`.
  - `toPublicProfile` with `birthDisplay: "age"` → `birth` equals `{ display: "age", age: 8 }` and the serialized result does not contain `"2018-06-15"`; `"date"` → `{ display: "date", date: "2018-06-15" }`; `"hidden"` → no `birth`; `"age"` without `dateOfBirth` → no `birth`.
  - `nameDisplay: "first"` → `fullName === "Sam"`.
  - all four emergency switches off with `carriesEpinephrine: false` → `emergencyInfo` undefined; `showContactPhone: false` → `contactPhone` undefined while `contactName` kept.
  - `can("viewer","editContent") === false`, `can("editor","editVisibility") === true`, `can("editor","manageBands") === false`, `can("admin","deletePerson") === true`.
  - `defaultVisibility("self")` → `{ nameDisplay: "full", birthDisplay: "hidden", showEpinephrineLocation: false, showContactName: false, showContactPhone: false, showCarePlan: false }`; `defaultVisibility("cared-for")` → first name, birth hidden, location/name/phone shown, care plan hidden.
  - `isChecklistComplete` true only when all five `checklistSections` are in `completedSections`.
- [ ] **Step 2: Run** `npx vitest run src/features/owner/owner-domain.test.ts` — expect FAIL (modules missing).
- [ ] **Step 3: Implement** the four modules and the `PublicProfile.birth` field. `ageOn` compares month/day in local time; a 29 Feb birthday counts as passed from 1 March in non-leap years.
- [ ] **Step 4: Run** the test file — expect PASS; `npm run typecheck` clean.
- [ ] **Step 5: Commit** `feat(owner): add owner domain model and public projection`

### Task 2: Public views show birth and the original-language marker

**Files:**
- Modify: `src/features/profile/profile-band.tsx`, `public-profile-page.tsx`, `staff-view-page.tsx`, `localized-profile-text.ts`, `food-allergy-board.tsx`, `staff-allergy-board.tsx`, `medicine-profile-details.tsx`, `emergency-info-section.tsx`, `emergency-summary.tsx`, `translations.ts`
- Create: `src/features/profile/original-language-marker.tsx`
- Test: `src/features/profile/profile-pages.test.tsx` (extend)

**Interfaces:**
- Consumes: `PublicProfile.birth` (Task 1).
- Produces: `translations[lang].birthAge(age: number): string`, `translations[lang].birthDate(formatted: string): string`, `translations[lang].writtenIn(languageName: string): string`; `<OriginalLanguageMarker sourceLanguage={lang} viewerLanguage={lang} />` renders nothing when equal.

- [ ] **Step 1: Write failing tests:** public page with `birth: { display: "age", age: 8 }` shows "Age 8" inside the band region (role `region` labelled by the name heading); staff view shows the same; with `{ display: "date", date: "2018-06-15" }` the band shows the date formatted with `Intl.DateTimeFormat(locale, { dateStyle: "long" })`; a custom food whose only text is `{ fr: "Kiwi doré" }` viewed in `en` shows "Written in Français" next to it; viewed in `fr`, no marker.
- [ ] **Step 2: Run** `npx vitest run src/features/profile/profile-pages.test.tsx` — expect the new tests to FAIL.
- [ ] **Step 3: Implement.** Band shows the birth line beneath the allergy count/label. Marker appears where free text renders via `localizeProfileText` (custom foods on both boards, medicine reaction/notes) and for the epinephrine location when the viewer's language has no translation. Add the three strings in all five languages.
- [ ] **Step 4: Run** unit tests (all) and `npm run test:e2e` — expect PASS (demo data has full translations, so existing e2e is unchanged).
- [ ] **Step 5: Commit** `feat(profile): show opt-in age or birth date and original-language markers`

### Task 3: Owner store and local owner API

**Files:**
- Create: `src/features/owner/owner-store.ts`, `owner-api.ts`, `owner-seed.ts`
- Test: `src/features/owner/owner-api.test.ts`

**Interfaces:**
- Consumes: Task 1 types, `can`, `defaultVisibility`, `emptyProfileContent`.
- Produces:
  - `interface OwnerStore { get<T>(key: string): Promise<T | undefined>; put<T>(key: string, value: T): Promise<void>; delete(key: string): Promise<void>; keys(prefix: string): Promise<string[]> }`; `memoryStore(): OwnerStore`; `indexedDbStore(name = "bala-owner"): OwnerStore`.
  - `type OwnerErrorCode = "forbidden" | "notFound" | "lastAdmin" | "invalidCode" | "bandUnavailable" | "selfExists" | "invalid"`; `class OwnerApiError extends Error { code: OwnerErrorCode }`.
  - `interface OwnerApi` with:
    `currentAccount(): Promise<Account>`;
    `listPeople(): Promise<Person[]>`; `getPerson(id): Promise<Person>`;
    `createPerson(input: { fullName: string; relationship: "self" | "cared-for" }): Promise<Person>`;
    `updateSection(id, section: SectionId, patch: Partial<OwnerProfileContent> | Partial<Visibility> | DetailsPatch, expectedVersion: number): Promise<Person>`;
    `deletePerson(id): Promise<void>`;
    `getBand(bandId): Promise<{ status: "unclaimed" } | { status: "active"; publicProfile: PublicProfile } | { status: "disabled" }>` (unknown IDs return `"disabled"`);
    `listBands(personId): Promise<Band[]>`; `claimBand(input: { bandId: string; code: string; personId: string }): Promise<Band>`; `disableBand(bandId): Promise<void>`;
    `listMembers(personId): Promise<Member[]>`; `setRole(personId, accountId, role): Promise<void>`; `removeMember(personId, accountId): Promise<void>`; `leave(personId): Promise<void>`;
    `createInvite(input: { email: string; access: { personId: string; role: Role }[] }): Promise<Invite>`; `listInvites(personId): Promise<Invite[]>`; `revokeInvite(id): Promise<void>`; `acceptInvite(id): Promise<void>`.
  - `createLocalOwnerApi(store: OwnerStore, getAccountId: () => string, now?: () => Date): OwnerApi`.
  - `type Account = { id: string; name: string; email: string }`; `devAccounts: Account[]` (admin "Alex Morgan", co-parent "Jordan Morgan", grandparent "Rosa Diaz"); `seedBands: { id: string; code: string }[]` (at least three, IDs ≥ 22 URL-safe chars).
  - `type DetailsPatch = { fullName?: string; firstName?: string; dateOfBirth?: string | null }`.
- [ ] **Step 1: Write failing tests** against `createLocalOwnerApi(memoryStore(), () => accountId)`:
  - creator becomes admin; a second `createPerson({ relationship: "self" })` rejects with `selfExists`.
  - `updateSection` adds the section to `completedSections`, bumps `version`, rejects a stale `expectedVersion` with `invalid`; a viewer gets `forbidden`; an editor updating `visibility` succeeds.
  - `claimBand` with a seed code succeeds, a wrong code → `invalidCode`, reusing a claimed band → `bandUnavailable`; `getBand` returns `active` with `toPublicProfile` output, `disabled` after `disableBand`; `deletePerson` disables that person's bands.
  - `setRole(only admin → "viewer")`, `removeMember(only admin)`, `leave()` by only admin → `lastAdmin`; non-admin `leave()` succeeds.
  - `acceptInvite` grants listed access; it does not change an existing membership's role.
  - members returned to a viewer have `email: ""`; to an admin, real emails.
- [ ] **Step 2: Run** `npx vitest run src/features/owner/owner-api.test.ts` — expect FAIL.
- [ ] **Step 3: Implement.** Keys: `person:{id}`, `member:{personId}:{accountId}`, `band:{id}`, `invite:{id}`. Seed unclaimed bands on first access. Every mutation checks `can(role, action)` for the current account. Activation codes compared exactly; no attempt limiting (server-side later).
- [ ] **Step 4: Run** the test file — expect PASS.
- [ ] **Step 5: Commit** `feat(owner): add local owner API over a pluggable store`

### Task 4: Owner copy and routes

**Files:**
- Create: `src/features/owner/owner-copy.ts`
- Modify: `src/app/use-hash-route.ts`
- Test: `src/app/use-hash-route.test.ts` (extend), `src/features/owner/owner-copy.test.ts`

**Interfaces:**
- Produces:
  - `type OwnerRoute = { name: "me" } | { name: "addPerson" } | { name: "person"; personId: string } | { name: "section"; personId: string; section: SectionId } | { name: "preview"; personId: string } | { name: "claimWithCode" } | { name: "invite" } | { name: "acceptInvite"; token: string } | { name: "band"; bandId: string } | { name: "bandClaim"; bandId: string; code?: string }`.
  - `resolveOwnerRoute(hash: string): OwnerRoute | null` and `buildOwnerHash(route: OwnerRoute): string` for the route table in the spec (`#/me`, `#/me/people/new`, `#/me/people/{id}`, `#/me/people/{id}/{section}`, `#/me/people/{id}/preview`, `#/me/bands/claim`, `#/me/sharing/invite`, `#/me/invites/{token}`, `#/b/{bandId}`, `#/b/{bandId}/claim?code=…`); `AppRoute` gains `"owner"` and `"band"`; `useHashRoute` exposes `ownerRoute`.
  - `ownerCopy: Record<SupportedLanguage, OwnerCopy>` containing every string the owner screens use (headings, section names, summaries, buttons, roles, errors keyed by `OwnerErrorCode`, privacy notes, first-run question and options exactly as in the spec: "Who will wear this band?", "Me", "Someone I look after", with the hint "a child, family member, or someone I care for").
- [ ] **Step 1: Write failing tests:** round-trip `buildOwnerHash(resolveOwnerRoute(h)) === h` for each route; `#/me/people/x/unknown` → `null`; `#/b/abc/claim?code=XY12` → `{ name: "bandClaim", bandId: "abc", code: "XY12" }`; owner routes resolve to `null` when `ownerSetupEnabled` is false (band routes still resolve). Copy test reuses the key-parity and no-empty-string checks from `review-i18n.test.tsx`.
- [ ] **Step 2: Run** both test files — expect FAIL.
- [ ] **Step 3: Implement.** Remove the old `"owner"` prototype route handling (`#/owner/...`).
- [ ] **Step 4: Run** tests — expect PASS; typecheck clean.
- [ ] **Step 5: Commit** `feat(owner): add owner routes and copy`

### Task 5: Owner shell, first run, people list, dev account switcher

**Files:**
- Create: `use-owner-api.ts`, `screens/owner-home.tsx`, `who-will-wear.tsx`, `people-list.tsx`, `dev-account-switcher.tsx`
- Modify: `src/app/app.tsx` (render owner routes inside `OwnerApiProvider`, lazy-loaded like Places), delete `owner-profile-page.tsx`, `use-owner-draft.ts` and their tests
- Test: `src/features/owner/screens/owner-home.test.tsx`

**Interfaces:**
- Consumes: `OwnerApi`, `ownerCopy`, `buildOwnerHash`, `devAccounts`.
- Produces: `<OwnerApiProvider api?: OwnerApi>` (default `createLocalOwnerApi(indexedDbStore(), …)`), `useOwnerApi(): { api: OwnerApi; accountId: string; setAccountId(id): void; refresh(): void; version: number }`.
- [ ] **Step 1: Write failing tests** (provider with `memoryStore`): no people → "Who will wear this band?" with options "Me" and "Someone I look after"; choosing "Me" creates a `self` person named from the account and lands on that person's profile page (heading = name), with no people list and a "Manage someone else's profile" link; with two people → list shows both names and an "Add a person" button; a viewer membership shows a "Viewer" badge on that row.
- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement.** Dev switcher renders only when `!import.meta.env.PROD`, as a small `Select` in the owner area header.
- [ ] **Step 4: Run** unit tests — expect PASS.
- [ ] **Step 5: Commit** `feat(owner): add owner home, first run and people list`

### Task 6: Profile page, section editor shell, unsaved-changes guard

**Files:**
- Create: `screens/profile-page.tsx`, `screens/section-editor.tsx`, `use-unsaved-guard.ts`
- Test: `src/features/owner/screens/profile-page.test.tsx`

**Interfaces:**
- Consumes: `isChecklistComplete`, `checklistSections`, `can`.
- Produces: `<SectionEditor personId section title dirty onSave(): Promise<void> canEdit>{fields}</SectionEditor>` (Save disabled until dirty; Cancel returns to the profile page; read-only `Notice` instead of fields when `!canEdit`); `useUnsavedGuard(dirty: boolean): { confirmOpen: boolean; confirm(): void; cancel(): void }` intercepting `hashchange` (restores the previous hash on cancel) and `beforeunload`.
- [ ] **Step 1: Write failing tests:** profile page lists cards in spec order (Personal details, Food allergies, Celiac & strict needs, Sensitivities, Medicine allergies, Emergency information, What's public, Bands, Shared with); "Getting started 0 of 5" for a new person and hidden once all five are saved; a viewer sees no Edit buttons and no checklist; an admin's "Delete profile" asks for confirmation in an `AlertDialog` naming the person and returns to `#/me` after deleting, while editors and viewers see no delete control; the guard: changing `location.hash` while dirty opens the dialog, Cancel restores the editor hash, Confirm proceeds.
- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement** cards with one-line summaries (e.g. "13 foods", "Not set up"); age shown when `dateOfBirth` exists.
- [ ] **Step 4: Run** — expect PASS.
- [ ] **Step 5: Commit** `feat(owner): add profile page and section editor shell`

### Task 7: Section editors

**Files:**
- Create: `screens/editors/*.tsx` (seven editors), `screens/translatable-field.tsx`
- Test: `src/features/owner/screens/editors.test.tsx`

**Interfaces:**
- Consumes: `SectionEditor`, `OwnerApi.updateSection`, existing `FoodCheckboxRow`, `FoodIcon`, catalogue helpers, `Accordion`, `Checkbox`.
- Produces: `<TranslatableField label value: LocalizedText | undefined onChange(value) uiLanguage />` — edits `values[original]`; "Add translation" reveals a language `Select` and an input per added language.
- [ ] **Step 1: Write failing tests:** foods editor (localized names in `fr`) saves selected IDs and a custom food as `LocalizedText` with `original: "fr"`; details editor saves `dateOfBirth`, and clearing it sends `null`; visibility editor hides the birth options until a date of birth exists and saves `birthDisplay: "age"`; emergency editor saves an epinephrine location with an added Arabic translation; medicines editor saves reaction/notes for penicillin; a viewer opening `#/me/people/{id}/foods` sees the read-only notice (Review Focus 3).
- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement** the seven editors; the foods editor reuses the old prototype's search + accordion behaviour with localized food names.
- [ ] **Step 4: Run** — expect PASS.
- [ ] **Step 5: Commit** `feat(owner): add profile section editors`

### Task 8: Preview

**Files:**
- Create: `screens/profile-preview.tsx`
- Test: `src/features/owner/screens/profile-preview.test.tsx`

**Interfaces:**
- Consumes: `toPublicProfile`, `PublicProfilePage`, `StaffViewPage`.
- [ ] **Step 1: Write failing test:** preview shows the banner "Preview — this is what someone scanning the band sees" (localized), renders the public view with visibility applied (hidden contact phone absent), and a toggle switches to the staff view.
- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement** with `toPublicProfile(person, new Date())`.
- [ ] **Step 4: Run** — expect PASS.
- [ ] **Step 5: Commit** `feat(owner): add profile preview`

### Task 9: Bands — band route, claim by tap, claim with code

**Files:**
- Create: `screens/band-route.tsx`, `screens/claim-band-form.tsx`
- Modify: `screens/profile-page.tsx` (Bands card actions)
- Test: `src/features/owner/screens/bands.test.tsx`

**Interfaces:**
- Consumes: `OwnerApi.getBand/claimBand/disableBand/listBands`, `PublicProfilePage`.
- Produces: `<BandRoute bandId code? />`, `<ClaimBandForm bandId? initialCode? onClaimed(band) />` (renders a band-ID input only when `bandId` is absent).
- [ ] **Step 1: Write failing tests:** `#/b/{seedId}` → "Claim this band" with only an activation-code field; `?code=` pre-fills it; wrong code → `invalidCode` message; single-person account claims without a person chooser; two-person account must choose (or "Add a person"); after claiming, `#/b/{id}` renders the public profile; disabled band → "This band isn't active"; Disable on the profile page asks for confirmation via `AlertDialog`; Replace opens claim-with-code and disables the old band after success.
- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement.** Band route works with the owner flag off for active/disabled bands; claiming requires the flag (shows unavailable otherwise).
- [ ] **Step 4: Run** — expect PASS.
- [ ] **Step 5: Commit** `feat(owner): add band claiming and band route`

### Task 10: Sharing — members, roles, invites, leave

**Files:**
- Create: `screens/sharing-card.tsx`, `screens/invite-page.tsx`, `screens/accept-invite-page.tsx`
- Test: `src/features/owner/screens/sharing.test.tsx`

**Interfaces:**
- Consumes: `OwnerApi` member/invite methods, `can`.
- [ ] **Step 1: Write failing tests:** admin sees role `Select` per member and "Invite"; the only admin's own row has no role control and shows the explanation line; invite page lists only people the inviter administers, "Everyone" ticks all, default role viewer; submitting creates a pending invite shown on each chosen person's card; accept page (switching to the invitee via `setAccountId`) grants access; a non-admin sees "Leave" and loses access after confirming; viewers see names and roles without emails.
- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** — expect PASS.
- [ ] **Step 5: Commit** `feat(owner): add sharing, roles and invitations`

### Task 11: End-to-end flows, docs, and cleanup

**Files:**
- Create: `e2e/owner.spec.ts`
- Modify: `playwright.config.ts` (build with `VITE_ENABLE_OWNER_SETUP=true` for the webServer), `docs/ARCHITECTURE.md`, `README.md`, `docs/ROADMAP.md` (tick completed frontend items only)
- [ ] **Step 1: Write e2e tests:** (a) single adult: `#/me` → "Me" → set food allergies and emergency info → Preview shows them and hides unpublished contact phone → reload keeps everything; (b) claim a seed band by `#/b/{id}` with its code → `#/b/{id}` shows the profile; (c) two people + invite Rosa as viewer for one → switch account → only that person listed, no Edit buttons; (d) Arabic: owner home and an editor render RTL without horizontal overflow at 360px; (e) dirty editor + browser back → dialog → Cancel keeps the form.
- [ ] **Step 2: Run** `npm run build && npm run test:e2e` — fix until all pass (existing 32 included).
- [ ] **Step 3: Update docs:** architecture API (`/v1/me/profiles`, `/v1/me/profiles/{id}`, `/v1/me/profiles/{id}/{section}`, members, invites, band claim with `profileId`), data model (`profile_members(profile_id, account_id, role)`, `invites`, `profiles.date_of_birth`, `birth_display`, visibility columns; drop `owner_account_id`); README "Current limits" and owner setup notes.
- [ ] **Step 4: Verify** `npm run typecheck && npm run lint && npm test && npm run test:e2e` all pass; screenshots light/dark/mobile/desktop/Arabic of owner home, profile page, one editor, preview, claim.
- [ ] **Step 5: Commit** `test(owner): add owner end-to-end flows and update docs`
