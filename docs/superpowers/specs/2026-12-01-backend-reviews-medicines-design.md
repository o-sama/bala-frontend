# Backend, shared reviews and medicine catalogue — design

Date: 2026-12-01 · Status: draft for approval · Builds on [`docs/ARCHITECTURE.md`](../../ARCHITECTURE.md)
and the owner setup design ([`2026-11-30-owner-profile-setup-design.md`](2026-11-30-owner-profile-setup-design.md)).

## Intent

Bala has owner-facing screens running against an on-device stand-in, and reviews that live only on
one device. This work makes both real, and turns reviews into a **community feature**: people with
allergies share which places handled their needs well, and readers find reviews from people with the
same allergies. It also fixes a gap the owner screens exposed: the medicine catalogue has a single
entry (penicillin) and no way to add a medicine that is missing.

## Goals

1. A Go backend implementing the owner API the frontend already uses (people, sections, bands,
   sharing), with the stand-in's rules enforced server-side.
2. Shared reviews: pseudonymous authors, allergies attached per review, filtering by allergy, posting
   limited to paying accounts, reporting and an admin moderation queue.
3. A medicine catalogue organised as classes with member drugs; owners select a whole class or
   specific drugs, and can add custom medicines.
4. The frontend switches from the stand-in to the real API without changing its screens.

## Non-goals (this round)

- Real Ory sign-in screens and a deployed Ory project (the backend verifies Ory sessions; local
  development uses a dev-only sign-in).
- Deploying to GCP (Terraform, Cloud Run, Cloud SQL) — designed here, built in a later phase.
- Payments: checkout, plans, prices, Stripe. Only an entitlement flag ("can publish") exists, set by
  admins.
- Public, logged-out access to reviews; search-engine indexing.
- Automated content moderation.
- More than one data region.

## Anti-goals (failure even if it "works")

- A review reveals whose allergy it describes, or anything from a profile the author didn't tick.
- The public band projection or reviews expose a date of birth, hidden emergency detail, or real name.
- Profile rules (roles, last admin, activation codes, conflicts) differ between stand-in and backend.
- Band IDs written to locked tags that can't be routed once a second region exists.
- Drug names presented to staff as authoritative before a clinician has checked them.

## Constraints

- Stack as decided in the architecture doc: Go, chi, OpenAPI (spec-first, oapi-codegen for the Go
  server and the TypeScript client), Postgres via pgx + sqlc, Cloud Run, Ory, Terraform.
- Data residency: **Canada (`northamerica-northeast2`, Toronto) for now**. Later expansion stores data
  where users are, so the design keeps a region seam (below).
- All user-facing strings in en, fr, es, ar (RTL), tr.
- Health data handling: least exposure, authorization on every request, audit of security-relevant
  changes.

## Approaches considered

| Approach | Trade-off | Decision |
| --- | --- | --- |
| **Spec-first OpenAPI**: write `api/openapi.yaml`, generate the chi server interface and the TS client, implement in Go | One contract both sides compile against; matches the architecture decision | **Chosen** |
| Code-first (Huma generates the spec from Go) | Spec follows code; frontend waits on the backend | Rejected earlier (architecture doc) |
| Hand-written clients | Drift between frontend and backend | Rejected |

Reviews: **shared** (chosen) vs private-to-account. Review identity: **pseudonymous with allergies
attached per review by choice** (chosen) vs no allergy link vs automatic full allergy list.
Medicines: **classes with members** (chosen) vs a flat list.

## Decisions (made with the owner)

- Reviews are shared with other Bala users to help people with allergies; only paying accounts can
  publish; moderation is kept light.
- Authors publish under a pseudonymous display name and choose, per review, which allergies it covered;
  readers filter by allergy.
- Medicines are classes with member drugs, whole-class or specific selection, plus custom medicines.
- Canada-only data for now; more regions later, storing data where users are.
- Accepted proposals: readers must be signed in (free or paid); entitlement flag instead of payments;
  report + admin queue; display name per account; allergies from any person the author manages;
  allergy IDs copied onto the review; custom items not attachable; one-time import of device reviews;
  three projects in the order medicines → backend + profiles → reviews; local-first build; admin
  allowlist.

---

## Project 1 — Medicine catalogue

### Catalogue

About 12 classes, each with common member drugs. **All names and the Arabic speech text are
unverified until reviewed by a pharmacist or clinician**; the catalogue file carries
`verified: false` per entry and a header comment saying so.

| Class (`id`) | Members (`id`) |
| --- | --- |
| Penicillins (`penicillins`) | penicillin, amoxicillin, ampicillin, amoxicillin-clavulanate, cloxacillin, piperacillin-tazobactam |
| Cephalosporins (`cephalosporins`) | cephalexin, cefazolin, cefuroxime, ceftriaxone, cefixime |
| Sulfonamide antibiotics (`sulfonamides`) | sulfamethoxazole-trimethoprim |
| Macrolides (`macrolides`) | azithromycin, clarithromycin, erythromycin |
| Tetracyclines (`tetracyclines`) | doxycycline, minocycline, tetracycline |
| Fluoroquinolones (`fluoroquinolones`) | ciprofloxacin, levofloxacin, moxifloxacin |
| NSAIDs (`nsaids`) | aspirin, ibuprofen, naproxen, diclofenac, ketorolac, celecoxib |
| Opioids (`opioids`) | codeine, morphine, tramadol, oxycodone, hydromorphone |
| Local anaesthetics (`local-anaesthetics`) | lidocaine, bupivacaine, articaine |
| Neuromuscular blockers (`neuromuscular-blockers`) | rocuronium, succinylcholine |
| Anticonvulsants (`anticonvulsants`) | carbamazepine, phenytoin, lamotrigine |
| Contrast media (`contrast-media`) | iodinated contrast, gadolinium contrast |

### Selection model

```ts
interface MedicineAllergies {
  classIds: MedicineClassId[]          // whole class
  drugIds: MedicineId[]                // specific drugs (members of classes not selected whole)
  custom: { id: string; name: LocalizedText }[]
  details: Record<string, { reaction?: LocalizedText; notes?: LocalizedText }> // keyed by class, drug or custom id
}
```

- Selecting a whole class clears that class's specific drugs (the class covers them).
- The editor mirrors the foods editor: search, class accordion, "Whole class" checkbox at the top of
  each class, member checkboxes, then "Other medicines" (custom, LocalizedText, max 80 chars) with
  reaction/notes for each selected entry.
- Staff and public views list whole classes as "Penicillins — whole class (includes amoxicillin,
  ampicillin, …)" and specific drugs under their class name; custom medicines appear with the
  original-language marker when untranslated.
- Existing data: the bundled demo profile's `penicillin` allergy is converted in place to the whole
  `penicillins` class with its details (owner decision: no other real profiles exist). The stand-in
  does not migrate; a locally stored profile in the old shape loads with no medicines.
- Selecting a whole class carries any reaction and notes recorded for its drugs onto the class.
- Unknown class or drug ids are dropped when displayed and rejected (`invalid`) when saved.

### Copy

Each class and drug: name in five languages, Arabic speech pronunciation, and for classes a short
"includes" phrase. Existing `medicineDetails` (drug family, alternate names) is replaced by the class
structure.

---

## Project 2 — Backend foundation and profiles

### Repository

New repo `bala-backend` (sibling of `bala-frontend`):

```
api/openapi.yaml         the contract; frontend generates its client from a pinned copy
cmd/api                  entry point
internal/httpapi         chi router, middleware, generated server glue
internal/auth            Ory session verification; dev auth
internal/account         accounts, display names, entitlements, admin allowlist
internal/profile         people, sections, visibility, public projection
internal/band            bands, activation, claim/disable
internal/sharing         members, roles, invites
internal/review          (project 3)
internal/store           pgx pool, sqlc queries, migrations (goose)
deploy/                  docker-compose for local Postgres; Terraform later
```

### Behaviour

The frontend stand-in (`src/features/owner/owner-api.ts`) and its tests are the behavioural spec:
every rule there (role checks, `notFound` for non-members, last admin, `selfExists`, activation-code
errors, `conflict` on stale versions, birth reset when the date is removed, future dates rejected,
email-matched invites, disabled bands re-claimable) is implemented server-side with equivalent
Go table tests. Endpoints are those in the architecture doc's API sketch; error responses carry the
same codes (`{ "error": { "code": "lastAdmin" } }`) so the frontend's translated messages apply.

### Auth

- Production: Ory session (cookie or bearer) verified via Ory's `toSession`; the Ory identity maps to
  an `accounts` row, created on first request.
- Local development: when `BALA_DEV_AUTH=true`, an `X-Dev-Account` header selects a seeded account.
  Rejected outright when the flag is unset; the flag must never be set in deployed environments.
- Admins: an allowlist of account IDs in configuration (`BALA_ADMIN_ACCOUNTS`).

### Region seam

- `accounts.region` (`ca` now). Profiles, bands and reviews carry the region of the creating account.
- Band IDs: `<region><version>_<22 random URL-safe chars>`, e.g. `ca1_Kq7vN2xLp9TmRz4bWc8sJd`. An edge
  router can send `/b/{id}` to the right region from the prefix alone. Existing seed IDs gain the
  prefix.
- Cross-region sharing and reviews are deferred; nothing else assumes a single database.

### Frontend switch

- `HttpOwnerApi` implements the existing `OwnerApi` interface using the generated client.
- `VITE_API_BASE_URL` set → HTTP API; unset → the stand-in (tests and offline demos keep working).
- The dev account switcher sends `X-Dev-Account` when talking to a dev-auth backend.

---

## Project 3 — Shared reviews

### Model

```
reviews       id, region, author_account_id, place_id (Google) | manual_place_name/address,
              overall_rating, allergy_rating (nullable), text, tags, allergen_ids (text[]),
              visibility (private|published), status (visible|hidden), created_at, updated_at
review_photos id, review_id, object_key, status (pending|ready|rejected)
review_reports id, review_id, reporter_account_id, reason, created_at, resolved_at
accounts      + display_name (nullable), plan (free|paid)
```

- `allergen_ids`: catalogue IDs of foods, dietary conditions and sensitivities the author ticked,
  copied at posting time. Medicines and custom items are not attachable (not relevant to restaurants;
  free text can't be filtered).
- `private` reviews behave like today's device reviews but sync across devices; any account can
  keep them. `published` requires `plan = paid` and a display name.

### Rules

- Readers: any signed-in account sees published, visible reviews. Authors also see their own hidden
  reviews with a "hidden by moderators" notice. Admins see everything.
- The author's display name is shown; nothing from their profiles is, other than the ticked allergens
  (never whose they are).
- Posting limits: 10 published reviews per account per day; text and photo limits as today.
- Reporting: one report per account per review; a review with 3 open reports is hidden pending admin
  review. Admins hide, restore, or dismiss reports.
- Photos: signed upload to Cloud Storage (fake-gcs-server locally), verified server-side before
  `ready`; published reviews serve photos through the API, not public bucket URLs.

### API (additions)

```
GET    /v1/me                              { displayName, plan, region }
PUT    /v1/me/display-name                 { displayName }  (3–30 chars, unique, no URLs)
GET    /v1/places/{placeId}/reviews        ?allergens=peanut,sesame&cursor=   (signed-in)
GET    /v1/reviews                         ?allergens=…&cursor=                (signed-in feed)
GET    /v1/me/reviews                      POST /v1/me/reviews { …, visibility, allergenIds }
PATCH  /v1/me/reviews/{id}                 DELETE /v1/me/reviews/{id}
POST   /v1/me/reviews/{id}/photos          POST …/photos/{photoId}/complete
POST   /v1/reviews/{id}/report             { reason }
POST   /v1/me/reviews/import               [device reviews] → private reviews
GET    /v1/admin/reports                   POST /v1/admin/reviews/{id}/hide | restore
PUT    /v1/admin/accounts/{id}/plan        { plan }
```

### Frontend

- Places: after choosing a place, its published reviews appear (with an allergy filter defaulting to
  the reader's own profiles' allergies), then "Write a review".
- Review form: visibility (Private / Published, Published disabled with an explanation for free
  accounts), "Which allergies did this visit cover?" with chips from the people the author manages,
  display-name prompt on first publish.
- My reviews: the author's private and published reviews, status badges, edit/delete.
- Report action on others' reviews; a small admin page lists reports (visible only to admins).
- One-time import offer for device-stored reviews after sign-in.

---

## Calls made while writing (owner can override)

- Medicines are not attachable to reviews; custom foods/medicines aren't either.
- Free accounts may keep private reviews (synced); only publishing needs the paid entitlement.
- Three open reports auto-hide a review pending admin review; posting limit 10/day.
- Display names are unique, 3–30 characters, without URLs; changing one updates all past reviews.
- Photos of published reviews are served through the API, not as public bucket URLs.
- `penicillin` maps to the whole `penicillins` class on migration.
- Goose for migrations; docker compose + fake-gcs-server for local storage.
- Published reviews of manually entered places (no Google place ID) appear in the feed and the
  author's list but not on any place page, since they can't be matched across users.
- The paid entitlement is per account: in a family, each adult who wants to publish needs it.
- Losing the paid entitlement keeps existing published reviews published; it only blocks new ones
  (and republishing after an edit keeps working for reviews that were already published).
- Terms of Use, privacy policy and Google's attribution terms must exist before public launch; they
  are not part of this build.

## Left to the builder

- Exact Go package internals, sqlc query shapes, migration file names.
- Pagination cursor format; index choices.
- UI details within the existing design system.
- How the OpenAPI spec is shared with the frontend (pinned copy vs package) as long as the client is
  generated, not hand-written.
