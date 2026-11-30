# Bala

Bala connects an NFC wristband to a shareable allergy profile. A visitor taps the
band to open the profile in a browser; staff mode presents the selected food or
medicine information for the person reviewing it. The longer-term direction is
an ecosystem of related products built around the same owner-managed profile.

[Live prototype](https://o-sama.github.io/bala-frontend/#/p/alex-demo)

This README is the general project roadmap. Checked items are implemented in the
prototype. Unchecked items are pending; sections labelled **candidate** or
**decision needed** record ideas we discussed without committing to build them.
The ordering below is a proposed sequence, not a delivery schedule.

## Implemented in the prototype

- [x] React, TypeScript and Vite SPA with shadcn-style/Radix UI components, hosted on GitHub Pages.
- [x] Responsive visitor and staff views, consistent cards, icons, and a layout that adapts to narrow and wide screens.
- [x] Specific food selections: 44 foods across tree nuts, legumes, milk, eggs, fish, crustaceans, molluscs, seeds, cereals, and mustard. Selecting one food does not select its whole family.
- [x] Custom food entries, including translated names when supplied.
- [x] Celiac disease highlighted among strict food requirements, separately from food allergies and sensitivities.
- [x] Optional sensitivities displayed as “avoid if possible”; the current catalogue includes lactose.
- [x] A separate medicinal-allergies tab shown only when configured. The current medicine catalogue contains penicillin, with optional per-profile reaction and notes.
- [x] Optional emergency information: epinephrine location, emergency contact, and a care-plan link. Personal information within this section is optional.
- [x] Staff mode follows the selected food/medicine tab. Food staff mode includes a preparation checklist; emergency information has a shortcut.
- [x] English, French, Spanish, Arabic, and Turkish; Arabic RTL; browser-language detection and a manual language selector.
- [x] Read aloud, a shortlist of available reading voices, pronunciation-focused Arabic speech text, speech cancellation/error handling, and Large text. Device voice quality still varies.
- [x] Language and Large text preferences remembered on the viewer's device.
- [x] Copy booking summary in the selected language, including exact dining requirements and a canonical profile link, with success feedback and a manual-copy fallback.
- [x] A hidden owner-setup prototype for selecting foods and adding custom entries.
- [x] Profile/Places/My reviews navigation, Google Maps place selection when configured, and device-local reviews with ratings, photos, and tags.
- [x] Noindex metadata on the prototype; automated build, type, lint, coverage, and mobile/desktop browser checks before Pages deployment.

### Current limits

Profiles are bundled demo data. There is no production backend, owner authentication,
activation service, payment flow, or cross-device profile editing. Unknown profile
links deliberately fall back to the demo for now. Owner-setup changes are held in
memory and are not a durable account or profile-storage system. The feature is
hidden unless `VITE_ENABLE_OWNER_SETUP=true` is set at build time.

Reviews are local to the device, not a shared restaurant-review service. The
booking summary excludes medicine and emergency details from its text, but its
link opens the **full public profile**; it is not a food-only access grant.
Noindex is an indexing request, not privacy or access control.

## Roadmap: product foundation

### 1. Validate the physical wristbands

- [ ] Order a small prototype batch and verify the delivered chip rather than relying on the listing title.
- [ ] Write a short HTTPS profile URL, read it back, and test tapping on and off the wrist.
- [ ] Validate the phone-writing workflow on the owner's Samsung S26 Ultra, then test visitor scans on both Android and iPhone.
- [ ] Check fit, readability, comfort, tap position, and durability before choosing a production band.
- [ ] Use a spare band to test irreversible locking and rejected rewrite attempts; keep other development bands writable.
- [ ] Choose the permanent domain and URL scheme before locking production bands.

Hardware research and the options considered are recorded below. Physical testing,
procurement, and successful locking are pending, not completed milestones.

### 2. Complete owner accounts and profile editing

- [ ] Add authentication, account recovery, and authorization for profile ownership.
- [ ] Make profile edits durable and available across devices.
- [ ] Complete onboarding and editing for food allergies, custom foods, celiac requirements, sensitivities, medicine details, and optional emergency fields.
- [ ] Let owners choose which optional personal information to publish.
- [ ] Support owner-supplied translations of free-text fields and clearly identify original-language fallbacks.
- [ ] Expand the medicine and sensitivity catalogues as needed without mixing them into food-allergy categories.
- [ ] Replace the demo fallback with a clear unavailable/disabled-profile state before using real customer bands.
- [ ] Keep owner setup gated until account and persistence flows are ready.

### 3. Provision, activate, and manage bands

- [ ] Generate opaque, cryptographically random public band identifiers and maintain an inventory record.
- [ ] Give each band a separate one-time activation code; store its hash and require authenticated claiming. A public scan or chip UID is not proof of ownership.
- [ ] Support unclaimed, draft, active, and disabled states.
- [ ] Build a provisioning flow: detect band, create identifiers and activation record, write URL, read back, verify, then mark ready.
- [ ] Add a deliberate production locking step with verification after the final URL is confirmed.
- [ ] Let owners deactivate lost bands and link replacement bands to their existing profile.
- [ ] Add a printable QR backup that reaches the same intended profile/band flow.

### 4. Prepare the backend and production hosting

- [ ] Keep the frontend portable between static hosts; validate asset paths, routing, caching, and deployment configuration when moving hosts.
- [ ] Choose a production domain that can outlive changes to hosting providers or products.
- [ ] Compare AWS S3 + CloudFront with a GCP-based option using actual traffic assumptions and storage, request, egress, backend, and operational costs.
- [ ] Design authenticated profile storage, publication controls, scoped sharing, revocation, backups, and recovery.
- [ ] Separate public scanning from authenticated owner operations.
- [ ] Decide what profile updates do to shared links and saved/exported copies.
- [ ] Review accessibility and translated terminology with real users; test native speech on the target phones.
- [ ] Maintain dependency audits and address the previously recorded development-tool advisory as part of release upkeep.

GitHub Pages is the prototype host. S3 + CloudFront and GCP are alternatives still
to evaluate, not parallel deployment commitments. Next.js, Go, and PostgreSQL
were previously suggested backend/application options; none has been selected.
A static frontend alone does not provide accounts, persistence, billing, or APIs.

## Discussed feature backlog

These are **candidates for prioritization**, not promises or work already started.

- [ ] **Bilingual staff view:** show the restaurant's selected language prominently with the owner's language underneath.
- [ ] **Downloadable dining card:** export a compact image/PDF and a printable, wallet-sized version of the selected dining requirements.
- [ ] **Offline/travel support:** make explicitly saved cards available without connectivity and show when a saved copy was produced. A first-time scan on an offline stranger's phone still cannot fetch a web profile.
- [ ] **Quick communication phrases:** display or read translated phrases such as “Please show this to the chef” and “Could you check the ingredient label?”
- [ ] **Personal preparation notes:** add optional owner-written food instructions alongside structured requirements. Per-profile medicine notes already exist.
- [ ] **Family and group dining:** manage multiple profiles and present a dining party's requirements while retaining clear attribution to each person.
- [ ] **Controlled sharing:** create food-only or purpose-specific links, with consent and revocation rules, instead of always linking to the full public profile.
- [ ] **Shared reviews, if pursued:** move beyond local storage with authenticated ownership, cross-device persistence, server-validated uploads, storage limits, and moderation before offering a community feed.

The existing copy-booking-summary button is the first reservation-sharing feature;
it should not be confused with an API integration or a restaurant acknowledgement.

## Restaurant integrations and partner API

OpenTable was the concrete integration example discussed. No partner approval,
access grant, connector, or native OpenTable feature has been obtained or built.

- [ ] Validate the workflow with diners and interested restaurants using the booking summary and profile link first.
- [ ] Define a versioned partner API with stable food identifiers, clear separation of allergies/conditions/sensitivities, documentation, examples, and a sandbox.
- [ ] Add explicit owner consent, narrowly scoped access, revocation, and secure partner authentication.
- [ ] Evaluate profile updates, webhooks, idempotency, and reservation-specific sharing as actual partner workflows become clear.
- [ ] Confirm a prospective platform's available APIs, permissions, commercial terms, and approval process before promising a connector.
- [ ] **Connector option:** Bala builds and maintains the integration using the platform's approved APIs; their engineering team does not necessarily need to build it.
- [ ] **Native integration option:** the platform adds a Bala connection inside its own booking experience, requiring its cooperation and development work.
- [ ] Develop the partner proposition: restaurant demand, clearer preparation requests, less manual entry, and an initial connector/pilot supported by Bala.

References for later investigation: [OpenTable API documentation](https://docs.opentable.com/)
and [partner application](https://www.opentable.com/restaurant-solutions/api-partners/become-a-partner/).
These links are research starting points, not confirmation that the needed write
permissions or allergy-sharing workflow are available to Bala.

## Wristband hardware options

The initial band should store a stable HTTPS URL as an NDEF URI record. Profile
content belongs in the application/backend so it can change without rewriting
the band. The current demo URL is useful for experiments, not yet a permanent
production provisioning scheme.

| Option | Role in the project | Decision still needed |
| --- | --- | --- |
| NTAG213 wristbands | Candidate for short profile URLs; 144 bytes of user memory, with less available for NDEF payload after formatting. | Verify the actual URL fits and the delivered chip is genuine/compatible. |
| NTAG215 wristbands | Preferred candidate in the earlier prototype research; 504 bytes of user memory provides more room. | Test the batch and compare delivered cost, fit, and read/write reliability. |
| NTAG216 wristbands | Another chip in the NTAG21x family; a capacity alternative if needed. | No specific seller or batch was selected; extra capacity is not automatically useful for a short URL. |
| Phone writing | Use the phone's built-in NFC radio with a compatible tag-writing app. | Validate the complete workflow on the Samsung S26 Ultra; software cannot add NFC to a phone without an NFC radio. |
| Local Mac writing | Use a compatible USB NFC reader/writer and desktop software. ACR122U/ACR1252U were researched as options with NFC Tools Desktop. | Choose and test a reader only if desktop or batch provisioning needs it. |

### Historical Amazon.ca candidates

The following offers were recorded on **2026-10-21**, for Toronto delivery, before
tax. These are archived research figures, not current prices or availability.
Recheck the offer, chip specification, seller, and delivered total before ordering.

| Candidate | Recorded item price | Recorded shipping | Earlier assessment |
| --- | ---: | ---: | --- |
| [YARONGTECH NTAG215, 5 black wristbands](https://www.amazon.ca/dp/B09N3C1G39) | C$25.30 | C$5.54 | Preferred prototype candidate at the time; verify the received chip and locking behaviour. |
| [YARONGTECH NTAG213, 5 adjustable black wristbands](https://www.amazon.ca/dp/B077XDGZJ6) | C$31.21 | C$5.24 | Alternative; a customer report questioned the delivered chip, so verification is especially important. |

Earlier research rejected B0F4Y9X6WP because its NTAG213 title conflicted with
MF1 1k S50 specifications, and B0DB1QM26J because the actual deliverable offer was
much more expensive than the search price. Neither is a validated substitute.

### Writing and permanent locking

Genuine NTAG213/215/216 tags support irreversible hardware lock bits. Password
protection is not the same as permanent immutability. Test the chip-aware locking
process on a spare tag and verify it covers the relevant memory areas.

Locking fixes the bytes on the tag, including its URL; it does **not** freeze the
web profile, prevent copying the URL, or establish ownership. Keeping the URL on
a controlled domain allows profile and hosting updates after the band is locked.

Technical references from the original research:
[NXP NTAG213/215/216](https://www.nxp.com/products/NTAG213_215_216),
[NXP lock mechanism](https://docs.nxp.com/bundle/NTAG213_215_216/page/topics/static_lock_bytes_ntag21x.html),
[NFC Tools Desktop](https://www.wakdev.com/en/apps/nfc-tools-pc-mac), and
[tested readers](https://www.wakdev.com/en/apps/nfc-tools-pc-mac/nfc-readers-for-nfc-tools-pc-mac.html).

## Commercial decisions and future ecosystem

- [ ] **Band sale price: decision needed.** Work out landed hardware cost, provisioning, packaging, fulfilment, payment fees, replacements/returns, and margin before choosing a retail price.
- [ ] **Subscription: tentative hypothesis of US$5/year.** Validate whether this supports infrastructure, support, and payment costs; it is not an announced or implemented plan.
- [ ] Compare a standalone band/profile offer with future subscriptions, bundles, and tiers as more ecosystem products become concrete.
- [ ] Define what a band purchase includes, renewal behaviour, and what happens to profile access if a subscription ends.
- [ ] Add checkout, billing, subscription management, and support workflows only once the product/package decisions are made.
- [ ] Identify the additional ecosystem products and their shared profile/access model; the other product ideas are not specified enough here to turn into implementation commitments.

## Deliberately deferred

Profile-confidence or verification badges were explicitly left out for now.
AI menu scanning and automatic “safe dish” recommendations were discussed as
things to hold off on, not near-term features. No food should be inferred safe
because it is absent from a profile, and no capability here guarantees that a
restaurant can safely accommodate a requirement.

## Development

The frontend uses React, TypeScript, Vite, and Radix UI. Install dependencies with
`npm ci`, then run `npm run dev`. Build with `npm run build`; inspect that build
with `npm run preview`.

## Place reviews

The desktop navbar and mobile bottom navigation switch between Profile, Places and My reviews. Staff mode keeps its focused presentation without the navigation bar.

Reviews have a required overall score (1–5), an optional allergy accommodation score (1–5 or Not assessed), a required written review (2,000 characters maximum), up to five photos (JPEG/PNG/WebP, 5 MB each), and up to eight custom tags (30 characters each). The form validates images by decoding them before accepting them.

Reviews and photo blobs persist in IndexedDB through `reviewRepository`, scoped to the active demo profile. They are device-local: there is no backend, authentication, cross-device sync or community review feed. Clearing site data removes the reviews. Profile IDs are navigation scope, not authorization. A future shared backend must authenticate owners, authorize access, validate uploads server-side, and replace this repository with remote persistence.

### Connect Google Maps

1. Copy `.env.example` to `.env.local`.
2. Set `VITE_GOOGLE_MAPS_API_KEY` to a browser API key from a billing-enabled Google Cloud project.
3. Enable **Maps JavaScript API** and **Places API (New)**.
4. Restrict the browser key to the app's HTTP referrers and the required APIs. Vite variables are public browser configuration, not secrets.
5. Optionally set `VITE_GOOGLE_MAPS_MAP_ID` to a production map ID. Development defaults to Google's `DEMO_MAP_ID`.
6. Restart Vite after changing environment variables.

Without configuration, Places shows an explicit unavailable state. There is no hardcoded Google key or pretend place catalog. With configuration, Google's current `PlaceAutocompleteElement` selects existing places, requests their name/address/location, and centers the embedded Google map. Only the Google Place ID is persisted with user-authored review content; Google business details stay in memory and are fetched fresh for review cards. Reviews are not published to Google.

Before a public launch, provide app-specific public Terms of Use and a Privacy Policy incorporating Google's required terms, and verify attribution and any regional conditions against the [Places policies](https://developers.google.com/maps/documentation/places/web-service/policies). The prototype does not supply legal documents.

API references: [Autocomplete widget](https://developers.google.com/maps/documentation/javascript/place-autocomplete-new), [script loading](https://developers.google.com/maps/documentation/javascript/load-maps-js-api).

## Checks

- `npm run build`
- `npm run typecheck`
- `npm run lint`
- `npm test`
- `npm run test:coverage`
- `npm run test:e2e` (build first; needs Chromium installed with Playwright)

Browser review tests stub only the Google SDK boundary; they exercise the real UI, image decoding and IndexedDB persistence on mobile and desktop. Live Google billing, credentials and network integration require a configured project and are not exercised by those tests. Screenshots are written to `output/playwright/`.
