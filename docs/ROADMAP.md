# Bala roadmap

The general project roadmap. Checked items are implemented in the prototype (see the
[README](../README.md) for what exists today). Unchecked items are pending; sections
labelled **candidate** or **decision needed** record ideas we discussed without
committing to build them. The ordering below is a proposed sequence, not a delivery
schedule.
Minor issues deferred from code reviews are tracked in [KNOWN-ISSUES.md](KNOWN-ISSUES.md).

## Roadmap: product foundation

### 1. Validate the physical wristbands

- [ ] Order a small prototype batch and verify the delivered chip rather than relying on the listing title.
- [ ] Write a short HTTPS profile URL, read it back, and test tapping on and off the wrist.
- [ ] Validate the phone-writing workflow on the owner's Samsung S26 Ultra, then test visitor scans on both Android and iPhone.
- [ ] Check fit, readability, comfort, tap position, and durability before choosing a production band.
- [ ] Use a spare band to test irreversible locking and rejected rewrite attempts; keep other development bands writable.
- [ ] Choose the permanent domain and URL scheme before locking production bands.

Hardware research and the options considered are recorded in [HARDWARE.md](HARDWARE.md). Physical testing,
procurement, and successful locking are pending, not completed milestones.

### 2. Complete owner accounts and profile editing

- [ ] Add authentication, account recovery, and authorization for profile ownership.
- [ ] Make profile edits durable and available across devices.
- [ ] Complete onboarding and editing for food allergies, custom foods, celiac requirements, sensitivities, medicine details, and optional emergency fields. *(Frontend built against a local stand-in; needs the backend.)*
- [ ] Let owners choose which optional personal information to publish. *(Frontend built; needs the backend.)*
- [ ] Support owner-supplied translations of free-text fields and clearly identify original-language fallbacks. *(Frontend built; needs the backend.)*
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
