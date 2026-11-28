# Preferred Location implementation

## Delivered

- One location picker shared by the homepage and profile settings, with a mobile bottom sheet and desktop modal.
- Searchable region, province/equivalent independent-city, city/municipality, and optional barangay fields. Parent changes reset child selections. Main search finds provinces and independent cities; the city and barangay fields search within their selected parent.
- Pinned [PSGC 2026-Q2 records](https://github.com/Tenasia/ph-psgc), including independent/highly urbanized cities, NCR without invented provinces, and BARMM equivalent administrative areas. Index is bundled; area records load on demand and are cached.
- Use Current Location and homepage quick Locate Me actions. Native platforms use Expo foreground permission, one-shot balanced GPS, and native reverse geocoding. Web uses browser geolocation followed by BigDataCloud's client-side reverse geocoder, only with fresh permission-authorized coordinates.
- Exact normalized PSGC name matching with partial results where uncertain. Missing/ambiguous fields stay empty for manual correction. A detected area is never saved without confirmation.
- GPS animation with reduced-motion support, bounded GPS/network requests, duplicate-request guards, loading feedback, retry/manual fallback, and cancellation of stale responses.
- Private authenticated Supabase preference storage plus guest/account-scoped local persistence. Preferences contain selected, recent (up to 10), and saved (up to 10) service areas. Save errors stay visible; guest preferences are not presented as another account's preferences.
- Provider profile controls to add/remove up to 30 structured citywide or barangay service areas. Existing free-text service areas are preserved and are not guessed or silently converted.
- Real homepage sections: Professionals Near You, Available in Your Area, Top Rated Near You, and Recommended Services Near You. Empty optional sections are hidden. Approved, unsuspended providers must explicitly cover the selected city/barangay. Ratings/counts come from reviews; services and prices come from real service records. No distance is displayed because the current schema lacks verified public business coordinates.
- Home refresh invalidates nearby results, and confirming a different location automatically reloads them. Fake location presets and the homepage's fabricated unread-notification count were removed.

## Modified existing files

- [App configuration](./app.json): foreground location explanation; background location disabled.
- [Root layout](./src/app/_layout.tsx): shared location provider/picker.
- [Homepage](./src/app/index.tsx): shared location state and refresh; replaces sample recommended-service cards with nearby database results.
- [Profile](./src/app/profile.tsx): Preferred Location in settings and provider coverage controls.
- [Home header](./src/components/home-header.tsx): confirmed location display and quick GPS action.
- [Nearby professionals](./src/components/nearby-professionals.tsx): four real, location-scoped discovery sections and loading/error/empty states.

## New source and supporting files

- [Location context](./src/contexts/LocationContext.tsx)
- [Location picker](./src/components/location-picker.tsx)
- [Profile location/coverage controls](./src/components/preferred-location-settings.tsx)
- [PSGC loader](./src/lib/psgc.ts), [area model/validation](./src/lib/service-area.ts), and [GPS adapter](./src/lib/location-detection.ts)
- [Nearby-provider hook](./src/hooks/use-nearby-professionals.ts)
- [Bundled index and attribution](./src/data/psgc/README.md)
- [Location migration](./supabase/migrations/20261129_preferred_locations.sql)
- [Area tests](./tests/service-area.test.mjs)

No new dependencies were installed; Expo Location and AsyncStorage were already present. No credentials, private keys, or generated builds were added. Git publishing is handled by the subsequent authorized publishing task.

## Supabase deployment required

Review the live schema and migration history, then execute [20261129_preferred_locations.sql](./supabase/migrations/20261129_preferred_locations.sql) after the existing marketplace/profile/availability migrations. It has **not** been applied or tested against the live database by the agent.

The migration creates only the new private `user_location_preferences` table, extends the existing provider-details table with `service_areas`, and adds validation/coverage/discovery functions. Existing tables, policies, records, and free-text service areas remain. New preference-table policies restrict reads/writes to the owner. JSON constraints reject coordinate/address fields, including nested unexpected fields. Coverage RPCs use the caller's identity and existing RLS; the public discovery function returns only explicit public provider/service fields.

The existing [profile-creation migration](./supabase/migrations/20261128_autocreate_profiles.sql) remains a prerequisite if it has not been applied. Providers must complete their profile, add supported areas, and receive approval before appearing in nearby results. Legacy free-text coverage alone does not count as structured coverage. When the new SQL is missing, the app shows a loading/saving error instead of sample results.

This change does not replace broader existing marketplace policies. Earlier privacy/security findings in the [initial report](./IMPLEMENTATION-REPORT.md) still need independent review.

## Platform and external configuration

- Keep existing Supabase URL and public key configuration; no new API key or environment variable is required.
- Web GPS requires HTTPS, or localhost during development, browser support, and permission. No permission is requested on page load.
- Web sends the one-time position directly from the user's browser to BigDataCloud to identify the administrative locality. The sheet explains this before the action. There is no IP-location fallback. Review the provider's [fair-use requirements](https://www.bigdatacloud.com/docs/article/fair-use-policy-for-free-client-side-reverse-geocoding-api) for production scale. Denial, unavailable service, blocked network, or unmatched names retain manual selection.
- Native reverse geocoding depends on the operating system and available geocoding services. Never assume all four administrative levels will be returned.
- First-time manual area loading requires access to jsDelivr. The bundled region index remains available without it; previously loaded area records work from cache.
- Expo Go supports foreground location where available. Custom permission text in native standalone/development builds requires rebuilding the native app after the config change. No background permission or continuous tracking is used.
- Clearing browser/app storage clears guest preferences. Account preferences restore from Supabase after login. Separate guest/account caches avoid leaking a prior signed-in user's preference onto the logged-out homepage.
- Existing Vercel routing and environment variables are unchanged.

## Verification

- TypeScript check passed after the main integration and React-effect refactor.
- Lint passed with no errors or warnings after correcting the effect patterns and duplicate type imports.
- `node --test tests/*.test.mjs`: 15 tests passed, covering existing auth validation plus PSGC index integrity, independent cities, private-field stripping, restored preference validation, history deduplication, city/barangay coverage boundaries, reliable GPS name matching, unknown fields, and foreign-country fallback. Node emits a non-blocking module-format detection warning.
- Pre-commit verification for the authorized publishing task passed: `npx.cmd tsc --noEmit`, `npm.cmd run lint`, `node --test tests/*.test.mjs` (15 passed), and `npx.cmd expo export --platform web`. Generated web output remains ignored by Git. Node module-format and color-environment warnings were non-blocking.
- Browser walkthrough on the final development build passed: homepage selector, independent-city search, barangay search/selection, confirm/homepage update, guest persistence after reload, saved-area creation/removal, region-dependent resets, province/municipality search, profile/settings entry points, and closing/return navigation. Guest preferences were restored after persistence tests.
- Browser simulations passed for quick GPS permission denial, retry/manual fallback, successful GPS/geocoder name matching, confirmation-required behavior, mobile bottom-sheet geometry, and desktop modal geometry. Synthetic GPS/geocoder responses were intercepted in the browser; no synthetic coordinates were sent to the external service.
- No real device GPS, actual browser permission grants, live Supabase writes/RLS, or cross-device account restoration was verified. The local runtime reported unconfigured Supabase, so live provider discovery could not be exercised. Other existing homepage images encountered external image-request failures; the earlier app loading component also logs a web native-animation fallback warning. Neither prevented the location walkthrough.

## Remaining acceptance tests

1. Desktop and narrow/mobile layouts: open/close via homepage selector, quick Locate Me, profile card, and settings entry.
2. Permission grant, denial, disabled services, timeout, external geocoder failure, retry, close during GPS, and manual correction. Confirm GPS alone never saves a preference.
3. Select NCR → Quezon City → barangay; select a province → municipality → barangay; test highly urbanized cities, BARMM equivalent areas, and changing each parent field.
4. Confirm a location, refresh/restart, restore it, select recent/saved locations, and remove a saved area. Check storage contains no coordinates or private addresses.
5. With separate customer/provider accounts, verify account isolation and restoration, owner-only preference RLS, provider-only coverage changes, and failure feedback when SQL/network access is unavailable.
6. Add/remove provider coverage and verify all four homepage sections update for matching areas, citywide versus barangay coverage, availability, approval, real reviews, and real services. Test the profile and booking links returned by those records.

Other existing discovery screens (Explore/search/category pages) and unrelated sample homepage sections are outside this location-focused change and can still contain the earlier demo content. Full booking lifecycle/coverage enforcement remains part of the broader marketplace work; this task filters discovery and offers provider coverage management but does not retrofit every booking entry point.
