# Bala backend architecture

Proposed design for owner accounts, band activation, durable profiles and reviews. Nothing here
is built yet: the prototype is a static frontend with bundled demo data and device-local reviews
(see the [README](../README.md)). Items under **Open decisions** must be settled before building.

## Goals

- **Light to run:** no servers or clusters to manage; idle cost close to zero.
- **Scales without redesign:** public scans can spike; everything else is low, owner-driven traffic.
- **Go on the backend**, a static frontend, and infrastructure in Terraform.
- **Health-data care:** allergy, medicine and emergency details are sensitive. Treat them that way
  from day one (access control, minimal exposure, data residency, auditability).

## Overview

```
phone (NFC tap) ──► static frontend (CDN)          owner / reviewer
                          │                               │
                          ▼                               ▼
                   Cloud Run: one Go service  ◄──── Ory Network (login, recovery, passkeys)
                   ├─ public:  band → profile   cacheable, rate-limited
                   ├─ owner:   profile, bands, reviews   Ory session required
                   └─ admin:   band provisioning          separate credentials
                          │              │
                          ▼              ▼
                  Managed Postgres    Cloud Storage (review photos via signed URLs)
```

| Concern | Choice | Why |
| --- | --- | --- |
| Compute | Cloud Run, one Go service | Serverless containers: scales to zero and out automatically, no cluster. |
| HTTP | chi router + OpenAPI (oapi-codegen): **decided** | Route groups with per-group middleware; one spec generates the Go server interface and the frontend's TypeScript types. |
| Data access | pgx + sqlc | Plain SQL with generated, type-safe Go; no ORM. |
| Database | Managed Postgres | Small, relational data (bands → profiles → reviews). See **Open decisions** for Cloud SQL vs Neon. |
| Auth | Ory Network (hosted) | Login, recovery and passkeys without running an identity service. |
| Files | Cloud Storage, signed upload URLs | Photos go browser → bucket directly; the API never streams file bytes. |
| Edge | Cloudflare (free tier) in front of the domain | DDoS protection and rate limiting without paying for Cloud Armor early. |
| Frontend | Static hosting (Firebase Hosting or Cloudflare Pages) | The current SPA, moved off GitHub Pages once the domain exists. |
| Infra / CI | Terraform; GitHub Actions with Workload Identity Federation | Reproducible environments; keyless deploys (no service-account keys in GitHub). |

## The Go service

A **modular monolith**: one binary, one deploy, clear internal boundaries.

```
cmd/api/            main: config, wiring, graceful shutdown
internal/
  httpapi/          chi router, middleware, generated OpenAPI server glue
  profile/          profile read model and owner edits
  band/             provisioning, activation, disable/replace
  review/           reviews and photo upload flow
  account/          Ory identity → local account mapping
  store/            pgx pool, sqlc queries, migrations
api/openapi.yaml    the contract (source of truth for Go and TypeScript)
```

Route groups and their middleware:

| Group | Middleware |
| --- | --- |
| Public (`/v1/bands/{bandId}/profile`) | request ID, recovery, timeout, per-IP rate limit, cache headers |
| Owner (`/v1/me/...`, band claim) | the above + Ory session verification → account ID in context |
| Admin (`/v1/admin/...`) | the above + admin credential (Google IAP or a service identity), never exposed to owners |

Why chi rather than only `net/http`: the standard mux is fast enough at any realistic scale, but
per-group middleware (public vs owner vs admin) is needed from the first endpoint. chi handlers are
plain `net/http` handlers, so there is no lock-in. Gin/Echo/Fiber are avoided because they replace
the standard handler signature (Fiber is not built on `net/http` at all).

## Data model

```
accounts         id (uuid), ory_identity_id (unique), created_at
profiles         id (uuid), relationship (self|cared-for), self_account_id → accounts (nullable;
                 at most one "self" profile per account), full_name, first_name,
                 date_of_birth (nullable, opt-in), completed_sections (text[]), updated_at, version
profile_members  profile_id → profiles, account_id → accounts, role (viewer|editor|admin)
                 (pk profile_id + account_id; every profile keeps ≥ 1 admin)
profile_visibility profile_id (pk), name_display (full|first), birth_display (hidden|age|date),
                 show_epinephrine_location, show_contact_name, show_contact_phone, show_care_plan
invites          id, email, invited_by → accounts, created_at
invite_access    invite_id → invites, profile_id → profiles, role
profile_foods    profile_id → profiles, food_id            (catalogue IDs, e.g. "walnut")
custom_foods     id, profile_id, name (jsonb: language → text)
profile_conditions / profile_sensitivities
                 profile_id, catalogue id
profile_medicine_classes  profile_id, class_id      (whole class, e.g. "penicillins")
profile_medicine_drugs    profile_id, drug_id       (specific drugs from classes not selected whole)
custom_medicines id, profile_id, name (jsonb: language → text, 1–80 chars)
medicine_details profile_id, key (class, drug or custom medicine id), reaction, notes (jsonb translations)
emergency_info   profile_id (pk), carries_epinephrine, epinephrine_location (jsonb),
                 contact_name, contact_phone, care_plan_url, each optional and owner-published
bands            id (opaque public ID, in the NFC URL), profile_id (nullable), status
                 (unclaimed|active|disabled), activation_code_hash, batch, claimed_at, created_at
reviews          id, account_id → accounts, google_place_id (nullable), manual_place_name,
                 manual_place_address (both nullable; user-entered places), overall_rating (1–5),
                 allergy_rating (1–5, nullable), text, tags (text[]), created_at, updated_at
review_photos    id, review_id → reviews, object_key, content_type, bytes,
                 status (pending|ready|rejected)
audit_events     id, account_id, action, subject, created_at   (security-relevant changes)
```

Notes:

- **Catalogue IDs stay in the frontend** (foods, families, medicines): the API stores IDs, not
  translated names, so adding a language never touches the database.
- **Band IDs are opaque and random** (≥ 128 bits, URL-safe). A scan or chip UID proves nothing about
  ownership; claiming requires the separate one-time **activation code**, stored only as a hash.
- **One profile, many bands:** replacing a lost band disables the old ID and links the new one.
- **Many profiles per account, many managers per profile:** roles live on `profile_members`, never in
  URLs. An admin of one profile can be a viewer of another. The frontend's local stand-in
  (`src/features/owner/owner-api.ts`) implements these rules and is the reference for the API.
- **Free text** (custom foods, medicine reaction/notes, epinephrine location) is stored with its
  original language plus translations; public responses keep a language → text map and the client
  marks text shown in a language other than the reader's.
- **Birth details:** with `birth_display = age` the public response carries only the age, never the date.
- **Google place details are not stored**, only the place ID; a review has either a Google place ID or a user-entered manual place (matches the current prototype and
  Google's terms; details are fetched fresh for display).

## API sketch

```
# Public (no login)
GET    /v1/bands/{bandId}/profile          → public profile, or 404 when unknown/unclaimed/disabled

# Owner (Ory session)
GET    /v1/me/profiles                     POST /v1/me/profiles { fullName, relationship }
GET    /v1/me/profiles/{id}                DELETE /v1/me/profiles/{id}            (admin)
PUT    /v1/me/profiles/{id}/{section}      { patch, expectedVersion }  (section: details, foods,
                                           strict-needs, sensitivities, medicines, emergency, visibility)
GET    /v1/me/profiles/{id}/bands          POST /v1/me/bands/{bandId}/disable     (admin)
POST   /v1/bands/{bandId}/claim            { activationCode, profileId }          (admin of profileId)
GET    /v1/me/profiles/{id}/members        PUT/DELETE /v1/me/profiles/{id}/members/{accountId}  (admin)
POST   /v1/me/profiles/{id}/leave
POST   /v1/me/invites                      { email, access: [{ profileId, role }] } (admin of each)
GET    /v1/me/invites/{id}                 POST /v1/me/invites/{id}/accept         (invited email only)
DELETE /v1/me/invites/{id}
GET    /v1/me/reviews                      POST /v1/me/reviews
PATCH  /v1/me/reviews/{id}                 DELETE /v1/me/reviews/{id}
POST   /v1/me/reviews/{id}/photos          → { photoId, uploadUrl, expiresAt } (signed PUT URL)
POST   /v1/me/reviews/{id}/photos/{photoId}/complete   → server verifies the object, marks ready

# Admin (separate credentials)
POST   /v1/admin/bands                     create a batch: IDs + one-time activation codes
```

The public response has the same shape as today's `PublicProfile` type, so the frontend swaps
bundled demo data for one fetch. The unknown-profile demo fallback is replaced by an explicit
"profile unavailable" state (already on the roadmap).

## Key flows

**Scan.** The band holds `https://<domain>/b/{bandId}`. The static frontend loads and calls
`GET /v1/bands/{bandId}/profile`. Responses carry a short CDN cache (about a minute), so spikes are
absorbed at the edge while a disabled band stops resolving quickly. Production band URLs use a real
path, not today's `#/` hash route, so the static host needs an SPA fallback for `/b/*`.

**Activation.** Admin creates a batch; the band is written with its URL and locked; the activation
code ships with the band (card or QR). The owner signs in with Ory, enters the code, and the band is
claimed in one transaction (code hash checked, single use, attempts rate-limited).

**Review photo.** Client asks for an upload URL → uploads directly to Cloud Storage → calls
`complete`. The server checks size and type and that the image decodes before marking it `ready`;
unfinished uploads expire via a bucket lifecycle rule.

## Security and privacy

- **Enumeration:** band IDs are unguessable; the public route is rate-limited at the edge and in
  the service, and returns the same 404 for unknown, unclaimed and disabled bands.
- **Least exposure:** the public profile includes only fields the owner chose to publish; noindex
  stays, but it is not access control. Controlled, purpose-specific sharing links are a roadmap item.
- **Authorization:** every owner query is scoped by the account ID from the verified Ory session,
  never by an ID from the request body.
- **Secrets** in Secret Manager; no keys in the repo or in GitHub (Workload Identity Federation).
- **Validation** at the boundary from the OpenAPI schema, plus domain checks (ratings 1–5, tag and
  text limits, photo type/size), mirroring today's client-side rules.
- **Data residency:** allergy and emergency details are health information. If they must stay in
  Canada, run Cloud Run and the database in `northamerica-northeast2` (Toronto). Confirm privacy
  obligations (e.g. PIPEDA/PHIPA) with someone qualified before handling real customer data.
- **Backups:** managed Postgres point-in-time recovery; test a restore before launch.

## Environments and delivery

- `dev` and `prod` GCP projects, identical Terraform modules, separate Ory projects and buckets.
- Migrations run as a pre-deploy step (forward-only, reviewed in PRs).
- GitHub Actions: test → build container → push to Artifact Registry → deploy Cloud Run revision;
  the frontend keeps its existing build/lint/test/e2e gate.
- One warm Cloud Run instance in `prod` for the public route, so a first tap is never slow.

## Cost at prototype scale

Cloud Run's free tier covers roughly the first two million requests a month, so the bill is mainly
the database plus small storage, logging and warm-instance costs: tens of dollars a month, not
hundreds. Re-check current pricing before committing; these are estimates, not quotes.

## Scaling path

1. Default: one service, one database. Profiles, bands and reviews are small; a single managed
   Postgres instance lasts a long time.
2. If public scans dominate: lengthen edge caching or publish profile snapshots to Cloud Storage
   on save, so scans skip the API entirely.
3. If one area needs independent scaling or deploys (for example shared reviews with moderation):
   split it into a second Cloud Run service on the same database.
4. Kubernetes is not on this path.

## Alternatives considered

| Option | Why not (for now) |
| --- | --- |
| Supabase (Postgres + auth + storage) | Fastest start, but business logic moves into database policies and edge functions rather than Go, with more vendor coupling. |
| Firebase / Firestore | Document store is a poor fit for relational bands → profiles → reviews. |
| AWS Lambda / API Gateway | Equivalent to Cloud Run; GCP is the preferred cloud. |
| Fly.io | Closer to managing VMs again. |
| Kubernetes | Operational overhead with no benefit at this scale. |
| Gin / Echo / Fiber | Non-standard handler signatures; chi keeps plain `net/http`. |

## Decisions log

| Date | Decision | Notes |
| --- | --- | --- |
| 2026-11-30 | **HTTP router: chi**, with the API defined in OpenAPI and server/client types generated by oapi-codegen | Chosen over the standard `ServeMux` for route groups with per-group middleware (public / owner / admin); handlers stay plain `net/http`. |
| 2026-11-30 | Frontend component primitives: **Base UI** (via the shadcn/ui pattern) | Replaced Radix primitives in the prototype. |

## Open decisions

1. **Permanent domain and band URL scheme**: must be fixed before locking production bands.
2. **Data residency**: Canada-only → Cloud SQL in Toronto; otherwise Neon (scales to zero, runs on
   AWS/Azure regions) is an option.
3. **Reviews private or shared**: shared reviews add moderation, abuse handling and storage limits.
4. **What a public profile may contain by default**, and how owner publishing controls work.
5. **Admin access** for provisioning: Google IAP vs a CLI using a service identity.
