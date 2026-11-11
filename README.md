# Bala frontend

React, TypeScript and Vite. Install dependencies with `npm ci`, then run `npm run dev`.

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
- `npm run test:e2e` (build first; needs Chromium installed with Playwright)

Browser review tests stub only the Google SDK boundary; they exercise the real UI, image decoding and IndexedDB persistence on mobile and desktop. Live Google billing, credentials and network integration require a configured project and are not exercised by those tests. Screenshots are written to `output/playwright/`.
