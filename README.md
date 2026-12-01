# Bala

Bala connects an NFC wristband to a shareable allergy profile. A visitor taps the
band to open the profile in a browser; staff mode presents the selected food or
medicine information for the person reviewing it. The longer-term direction is
an ecosystem of related products built around the same owner-managed profile.

[Live prototype](https://o-sama.github.io/bala-frontend/#/p/alex-demo)

- [Roadmap](docs/ROADMAP.md): product foundation, backlog, partner integrations, commercial decisions
- [Wristband hardware](docs/HARDWARE.md): chip options, candidate listings, writing and locking
- [Backend architecture](docs/ARCHITECTURE.md): proposed Go service, data model, API and security for accounts, bands and reviews

## Implemented in the prototype

- [x] React, TypeScript and Vite SPA with shadcn-style/Radix UI components, hosted on GitHub Pages.
- [x] Responsive visitor and staff views, consistent cards, icons, and a layout that adapts to narrow and wide screens. Food allergies are grouped in one card by family, and narrow screens show a compact emergency summary (epinephrine location, one-tap call) near the top.
- [x] Self-hosted IBM Plex Sans and IBM Plex Sans Arabic, loaded per script, with no third-party font requests.
- [x] Specific food selections: 44 foods across tree nuts, legumes, milk, eggs, fish, crustaceans, molluscs, seeds, cereals, and mustard. Selecting one food does not select its whole family.
- [x] Custom food entries, including translated names when supplied.
- [x] Celiac disease highlighted among strict food requirements, separately from food allergies and sensitivities.
- [x] Optional sensitivities displayed as “avoid if possible”; the current catalogue includes lactose.
- [x] A separate medicinal-allergies tab shown only when configured. The medicine catalogue has 12 drug classes with common member drugs; owners select a whole class or specific drugs, add custom medicines, and record a reaction and notes for each. Drug names and translations are unverified until reviewed by a pharmacist or clinician.
- [x] Optional emergency information: epinephrine location, emergency contact, and a care-plan link. Personal information within this section is optional.
- [x] Staff mode follows the selected food/medicine tab. Food staff mode includes a preparation checklist; emergency information has a shortcut.
- [x] English, French, Spanish, Arabic, and Turkish across the profile, staff mode, Places and My reviews; Arabic RTL; browser-language detection and a manual language selector on every page.
- [x] Read aloud, a shortlist of available reading voices, pronunciation-focused Arabic speech text, speech cancellation/error handling, and Large text. Device voice quality still varies.
- [x] Language and Large text preferences remembered on the viewer's device.
- [x] Copy booking summary in the selected language, including exact dining requirements and a canonical profile link, with success feedback and a manual-copy fallback.
- [x] Owner area frontend (behind `VITE_ENABLE_OWNER_SETUP`): one or several people per account, a profile page of section editors with a setup checklist and preview, opt-in date of birth and visibility controls, owner-written translations, band claiming by tapping the band (or with a code), and sharing with viewer/editor/admin roles per person. It runs against a local stand-in for the planned API.
- [x] Profile/Places/My reviews navigation, Google Maps place selection when configured (or a manually entered place when it isn't, or when search can't find it), and device-local reviews with ratings, photos, and tags that can be edited or deleted.
- [x] Noindex metadata on the prototype; automated build, type, lint, coverage, and mobile/desktop browser checks before Pages deployment.

### Current limits

Profiles are bundled demo data. There is no production backend, owner authentication,
activation service, payment flow, or cross-device profile editing. Unknown profile
links deliberately fall back to the demo for now, with a prominent warning that the visitor is viewing a demo rather than that person's allergies. The owner area saves to a local
stand-in (IndexedDB in this browser) shaped like the planned API in `docs/ARCHITECTURE.md`; it is not a
durable, cross-device account system, sign-in is simulated with sample accounts, and invitation emails
are not sent. It is hidden unless `VITE_ENABLE_OWNER_SETUP=true` is set at build time. Band links
(`#/b/{bandId}`) resolve through the same stand-in.

Reviews are local to the device, not a shared restaurant-review service. The
booking summary excludes medicine and emergency details from its text, but its
link opens the **full public profile**; it is not a food-only access grant.
Noindex is an indexing request, not privacy or access control.

## Development

The frontend uses React, TypeScript, Vite, and Radix UI. Install dependencies with
`npm ci`, then run `npm run dev`. Build with `npm run build`; inspect that build
with `npm run preview`.

## Checks

- `npm run build`
- `npm run typecheck`
- `npm run lint`
- `npm test`
- `npm run test:coverage`
- `npm run test:e2e` (build first; needs Chromium installed with Playwright)

Browser review tests stub only the Google SDK boundary; they exercise the real UI, image decoding and IndexedDB persistence on mobile and desktop. Live Google billing, credentials and network integration require a configured project and are not exercised by those tests. Screenshots are written to `output/playwright/`.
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

Without configuration, Places asks for the place name (and optionally an address) instead; with configuration, the same manual entry is available under "Can’t find it?". Manual places are user-authored, so their name and address are stored with the review. There is no hardcoded Google key or pretend place catalog. With configuration, Google's current `PlaceAutocompleteElement` selects existing places, requests their name/address/location, and centers the embedded Google map. Only the Google Place ID is persisted with user-authored review content; Google business details stay in memory and are fetched fresh for review cards. Reviews are not published to Google.

Before a public launch, provide app-specific public Terms of Use and a Privacy Policy incorporating Google's required terms, and verify attribution and any regional conditions against the [Places policies](https://developers.google.com/maps/documentation/places/web-service/policies). The prototype does not supply legal documents.

API references: [Autocomplete widget](https://developers.google.com/maps/documentation/javascript/place-autocomplete-new), [script loading](https://developers.google.com/maps/documentation/javascript/load-maps-js-api).
