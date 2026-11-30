# Owner profile setup — frontend design

Date: 2026-11-30 · Status: draft for approval

## Intent

Bala profiles are bundled demo data today. Owners need to create and maintain the profiles their
bands open, for themselves or for people they look after. This round builds **the real owner-facing
screens** for that, ahead of the Go backend described in [`docs/ARCHITECTURE.md`](../../ARCHITECTURE.md).
When the backend exists, only a data adapter is swapped; the screens do not change.

It must serve **a single adult managing their own profile** and **a parent or carer managing
several people** equally well, without family-centric language or extra steps for the single case.

## Goals

1. Create, edit and preview complete profiles: food allergies (catalogue and custom), celiac and
   strict needs, sensitivities, medicine allergies with reaction/notes, emergency information.
2. One account manages one or more **people** (profiles). Each person can have several bands.
3. Claim a band with its activation code and link it to a person; see and manage band status.
4. Share a person's profile with other adults, choosing **which people** they get, with per-person
   roles: **viewer**, **editor**, **admin**.
5. Owners control what is public (name format, each optional emergency detail) and can preview
   exactly what a scanner and staff will see.
6. Owner-written free text can carry translations; untranslated text shows its original language.
7. Everything is localized (en, fr, es, ar with RTL, tr), accessible, and works in light and dark.

## Non-goals (this round)

- Sign-in, sign-up and recovery screens (Ory provides these; the app only links to them).
- Sending real emails, a real backend, cross-device sync, or server-side validation.
- Account deletion and data export.
- New catalogue entries for medicines, sensitivities or conditions.
- Changing what the public profile and staff views look like, beyond honouring visibility settings,
  the original-language marker, and showing age or date of birth on the band when the owner opts in.

## Anti-goals (failure even if it "works")

- A single adult has to go through a people list, family wording, or a "who is this for" step
  more than once.
- Anyone can tell from the screens that the data is local: the screens must call the same shapes
  the API will serve.
- A viewer can change anything, or a profile can end up with no admin.
- Edits to health information are saved without the owner deliberately saving them.

## Approaches considered

| Approach | Trade-off | Decision |
| --- | --- | --- |
| **A. Step-by-step onboarding, then a separate edit page** | Gentle first run, but two sets of screens for the same data that drift apart. | Rejected. |
| **B. One profile page of section cards** with a "Getting started" checklist and a preview, used for both first setup and later edits | One set of screens; matches how owners actually use it (editing over time). | **Chosen by the owner.** |

## Decisions (made with the owner)

- **Profile page shape:** option B above.
- **Several bands per account:** one account can manage several people (e.g. siblings); each band
  links to one person; a person can have several bands.
- **Both single adults and families:** the screens adapt to how many people the account manages.
- **Sharing:** the adult who creates a profile is its **admin**; an invited adult is a **viewer**
  by default; an admin can grant **editor** or **admin**. Invitations choose **which people** the
  invitee gets access to, with a role per person.
- **Date of birth is opt-in:** owners may record a date of birth, and may separately choose to
  show it on the public profile; both are off by default.
- **Claiming a band by tapping it:** an unclaimed band's link opens "Claim this band" with the band
  already identified, so the owner enters only the activation code. Typing the band ID and code is
  the fallback for phones without NFC.

## Design

### Routes (behind `VITE_ENABLE_OWNER_SETUP` until sign-in exists)

| Route | Screen |
| --- | --- |
| `#/me` | Account home: if the account manages exactly one person, renders that person's profile page directly; otherwise the **People** list. First visit with no people starts **Who will wear this band?** |
| `#/me/people/new` | Add a person (name, "Me" or "Someone I look after") |
| `#/me/people/{personId}` | Profile page (section cards, checklist, bands, sharing) |
| `#/me/people/{personId}/{section}` | Section editor: `details`, `foods`, `strict-needs`, `sensitivities`, `medicines`, `emergency`, `visibility` |
| `#/me/people/{personId}/preview` | Preview as scanner, with a toggle to staff view |
| `#/b/{bandId}` | The band's own link (what the NFC tag opens). Active → that person's public profile; unclaimed → **Claim this band**; disabled or unknown → "This band isn't active" |
| `#/b/{bandId}/claim` | Claim this band: activation code (pre-filled from `?code=` when opened from the card's QR), then choose or create the person |
| `#/me/bands/claim` | Fallback "Claim with a code": band ID + activation code typed from the card |
| `#/me/sharing/invite` | Invite an adult: email, which people, role per person |
| `#/me/invites/{token}` | Accept an invitation (stand-in: accepts locally) |

The hidden `#/owner/{id}` prototype is removed; its food picker is reused in the foods editor.

### Screens

**First run — "Who will wear this band?"**: `Me` or `Someone I look after (a child, family
member, or someone I care for)`. `Me` pre-fills the name from the account; the other asks for the
person's name. Shown once; afterwards "Add a person" asks the same question inline.

**People list (2+ people):** one row per person: name, band summary ("2 bands · active"),
profile summary ("9 allergies" or "Not set up"), the viewer's role badge when not admin.
"Add a person" button. Single-person accounts never see this list; their profile page ends with a
quiet "Manage someone else's profile" link.

**Profile page:**

```
Sam                                   [Preview ↗]
┌ Getting started ─ 2 of 5 ───────────────────────┐   (hidden once all done)
┌ Personal details ───────── Sam · age 8 ── [Edit] ┐
┌ Food allergies ─────────── 13 foods ── [Edit] ┐
┌ Celiac & strict needs ──── Celiac ──── [Edit] ┐
┌ Sensitivities ──────────── Lactose ─── [Edit] ┐
┌ Medicine allergies ─────── Not set up ─ [Add]  ┐
┌ Emergency information ──── 3 of 4 ──── [Edit] ┐
┌ What's public ──────────── First name only ─ [Edit] ┐
┌ Bands ─ BAND-7Q… active · [Disable] [Replace] · [+ Claim a band] ┐
┌ Shared with ─ You (admin) · Jordan (viewer) [Change] · pending: lee@… ┐
```

- Checklist steps, in order: food allergies, strict needs, sensitivities, medicines, emergency.
  A step counts as done once the owner has **saved** that section at least once (saving "none" is
  a valid answer, so a person with no medicine allergies can complete it).
- Cards show a one-line summary of saved content or "Not set up".
- Editors and viewers see the same page; controls they cannot use are absent (not disabled).

**Section editors** (one focused view each, own route, explicit **Save** and **Cancel**):

- *Personal details:* full name, first name (pre-filled from the full name, editable), and an
  optional **date of birth** with a note that it is private unless shown under "What's public".
  Not part of the "Getting started" checklist.

- *Food allergies:* the existing catalogue picker (search, family accordion, checkboxes) plus
  custom foods, all localized (today's prototype is English-only).
- *Celiac & strict needs:* the dietary-condition catalogue (celiac today).
- *Sensitivities:* the sensitivity catalogue (lactose today).
- *Medicine allergies:* catalogue medicines; per medicine optional reaction and notes.
- *Emergency information:* carries epinephrine (+ location), contact name, contact phone,
  care-plan URL — each optional.
- *What's public:* name format (full / first name only); **age and birth date**: hidden (default),
  age only, or full date of birth (only offered when a date of birth is recorded); and a show/hide
  switch per optional emergency detail (epinephrine location, contact name, contact phone,
  care-plan link). Allergies,
  conditions, sensitivities and medicine allergies are always public.

Free-text fields (custom food names, medicine reaction and notes, epinephrine location) are entered
in the owner's current language with an **Add translation** control per field for the other four.

**Unsaved changes:** leaving an editor with changes (in-app navigation, back button or closing the
tab) asks for confirmation via the existing `AlertDialog`; browser close uses `beforeunload`.

**Preview:** renders the existing `PublicProfilePage` and `StaffViewPage` with the person's
**public view** (visibility applied), plus a banner "Preview — this is what someone scanning the
band sees". Not reachable from public routes.

**Bands:** the primary flow is tapping the new band: its link (`#/b/{bandId}`) sees the band is
unclaimed and offers **Claim this band**, which only asks for the activation code. The card shipped
with the band carries the code and a QR code linking to `#/b/{bandId}/claim?code=…`, which pre-fills
it. **Claim with a code instead** on the profile page is the fallback for phones without NFC
(band ID + code typed). Claiming requires being signed in; until Ory exists the stand-in account is
always signed in, and the real flow will send unsigned visitors to sign-in and back. The stand-in
seeds a few unclaimed bands with known codes and rejects wrong codes with the same error the API
will return (attempt limits are server-side). After a valid code, choose the person or create one
inline; single-person accounts skip the choice. Each band
shows status (active / disabled) with **Disable** and **Replace** (replace = claim a new band for
the same person and disable the old one). Admin only.

**Sharing:** "Shared with" lists members with role badges and pending invites. Admins can change
roles, remove members and revoke invites; the last admin of a person cannot be removed or
demoted (control hidden, with an explanation line). The invite view takes an email, a checklist of
the people the inviter administers ("Everyone" shortcut) and a role per person (default viewer).
Stand-in: invites are stored as pending; the accept route turns them into memberships.

### Permissions (per person)

| Action | Viewer | Editor | Admin |
| --- | --- | --- | --- |
| See the full profile, including non-public details | ✓ | ✓ | ✓ |
| Edit allergies, conditions, medicines, emergency info | | ✓ | ✓ |
| Change what's public | | ✓ | ✓ |
| Claim, disable or replace bands | | | ✓ |
| Invite, change roles, remove members | | | ✓ |
| Delete the person's profile | | | ✓ |

Invariant: every person always has at least one admin.

### Privacy defaults

| | Name | Age / date of birth | Epinephrine location | Contact name | Contact phone | Care-plan link |
| --- | --- | --- | --- | --- | --- | --- |
| "Me" | full | hidden | hidden | hidden | hidden | hidden |
| "Someone I look after" | first name only | hidden | shown | shown | shown | hidden |

Date of birth is never recorded unless the owner enters it, and never public unless the owner
turns it on.

Rationale: someone looking after another person usually wants staff able to reach them; an adult
managing themselves opts in to publishing their own contact details.

### Data model (frontend types, mirroring the planned API)

```ts
type Role = "viewer" | "editor" | "admin"
type ProfileLanguage = "en" | "fr" | "es" | "ar" | "tr"

interface LocalizedText { original: ProfileLanguage; values: Partial<Record<ProfileLanguage, string>> }

interface Person {                       // GET /v1/me/profiles/{id}
  id: string
  fullName: string
  firstName: string
  relationship: "self" | "cared-for"
  dateOfBirth?: string                   // ISO date (YYYY-MM-DD); opt-in, private by default
  myRole: Role
  profile: OwnerProfileContent           // all fields, including non-public ones
  visibility: Visibility
  completedSections: SectionId[]
  updatedAt: string
  version: number                        // optimistic concurrency for later API PUTs
}

interface OwnerProfileContent {
  selectedFoodIds: FoodId[]
  customFoodAllergies: { id: string; name: LocalizedText }[]
  dietaryConditionIds: DietaryConditionId[]
  sensitivityIds: SensitivityId[]
  medicineAllergyIds: MedicineAllergyId[]
  medicineAllergyDetails: Partial<Record<MedicineAllergyId, { reaction?: LocalizedText; notes?: LocalizedText }>>
  emergencyInfo: { carriesEpinephrine: boolean; epinephrineLocation?: LocalizedText; contactName?: string; contactPhone?: string; actionPlanUrl?: string }
}

interface Visibility {
  nameDisplay: "full" | "first"
  birthDisplay: "hidden" | "age" | "date"   // default "hidden"; ignored without dateOfBirth
  showEpinephrineLocation: boolean; showContactName: boolean; showContactPhone: boolean; showCarePlan: boolean
}

interface Band { id: string; personId: string; status: "active" | "disabled"; claimedAt: string }
interface Member { accountId: string; name: string; email: string; role: Role }
interface Invite { id: string; email: string; access: { personId: string; role: Role }[]; status: "pending" }
```

A pure `toPublicProfile(person): PublicProfile` applies visibility and is what the public page,
staff view, booking summary and preview consume (it mirrors what `GET /v1/bands/{id}/profile` will
return). `PublicProfile` gains `nameDisplay` handling via `fullName`/`firstName` already present, and
free text moves to `LocalizedText` so renderers can show the original-language marker.

### Data access

An `ownerApi` interface with methods matching the planned endpoints (list/get/create/update people,
update a section, claim/disable/replace bands, members, invites). The stand-in implementation
persists to IndexedDB (like reviews) and simulates the API's authorization and validation errors
(role checks, last-admin rule, invalid activation code). A dev-only **"Signed in as"** switcher
(seeded local accounts: an admin, a co-parent, a grandparent) lets roles be exercised without Ory.

### Architecture doc changes

Update [`docs/ARCHITECTURE.md`](../../ARCHITECTURE.md): `/v1/me/profile` → `/v1/me/profiles` and
`/v1/me/profiles/{id}`; add `profile_members (profile_id, account_id, role)` and `invites`; replace
`profiles.owner_account_id` with membership rows; add band claim choosing a profile.

### Quality bar

- All new strings in five languages; RTL verified; light and dark.
- Unit tests for `toPublicProfile` (including birth display and age around birthdays), permissions, last-admin invariant, checklist completion, the
  stand-in API's errors; component tests for each editor's save/cancel and the claim flow.
- E2E: single adult first run → set up → preview; two-person account with a viewer invite showing
  read-only controls; band claim to a chosen person.
- Uses the existing Base UI primitives and `components/bala` building blocks; no new UI library.

## Calls made while writing (owner can override)

- `#/b/{bandId}` resolves through the stand-in owner data, so a locally claimed band opens its
  person's public profile. The existing `#/p/{id}` demo routes stay as they are.
- An account has at most one "Me" person.
- Deleting a person disables their bands; the band can then be claimed again only by an admin.
- Viewers and editors see co-managers' names and roles; only admins see their email addresses.
- Non-admins can **Leave** a profile shared with them; admins cannot leave if they are the last one.
- Accepting an invite only adds access to people the invitee does not already have; existing roles
  change through the role controls.
- Viewers do not see the "Getting started" checklist.
- When shown, age or date of birth appears on the profile band under the name (public and staff
  views). Age is computed from the date in the viewer's local calendar and localized.
- People list and profile cards show age to managers whenever a date of birth is recorded
  (managers can already see all details).
- Free text entered without choosing a language is stored with the owner's current UI language as
  its original.

## Left to the builder

- Exact copy beyond the strings named here, and visual details within the existing design system.
- Internal file layout under `src/features/owner/` and how editors share form state.
- IndexedDB schema for the stand-in.
- How the dev "Signed in as" switcher is exposed (must be absent from production builds).
