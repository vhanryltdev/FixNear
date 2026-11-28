# Sipalay intelligent discovery implementation

## Deployment status

This extends the [preferred-location implementation](./LOCATION-IMPLEMENTATION.md), preserving its confirmation-only GPS flow and private administrative-area preferences. No GitHub push, hosted migration, or hosted Auth account creation has been performed for this task. **Actual demo accounts created: 0.** The reproducible seed plan contains 35 providers across all 17 barangays plus one Customer; prepared fixture records are not live accounts.

Live Supabase integration and device acceptance remain pending. Do not interpret compilation or local database tests as proof of a working hosted marketplace.

## Discovery algorithm

The [database migration](./supabase/migrations/20261130_intelligent_discovery.sql) adds `discover_service_providers` without replacing existing tables or deleting records. Eligibility requires an approved, unsuspended Service Provider, a relevant real service, and explicit citywide/barangay coverage of the confirmed selected area. Each query word must occur in service title/description/specialization; category selection is combined with the query. No unrelated-service fallback is used.

Location groups are: same primary barangay; same-city providers within 10 km using reviewed reference points; remaining same-city providers; explicitly expanded cross-municipality providers within 25 km and the provider's travel limit. Coverage-only legacy records without a primary area are labeled "Serves Your Area", not falsely assigned to the customer's barangay. Within a group the server ranks availability, straight-line distance, genuine review rating, completed booking count, verification, then stable ID. Alternative user sorts operate on the bounded 200-result response, not an unlimited nationwide result set.

Numeric radii are 1, 3, 5, 10, 15, and 25 km. Unknown coordinates do not pass numeric distance filters. Administrative city matching is available without coordinates. City Proper selects Barangays 1-5 within Sipalay; no fictional "Sipalay Proper" barangay exists. Names are never alphabetically ranked as geographic proximity.

`location_reference_points` accepts reviewed public administrative centroids with an HTTPS source and review timestamp. It is intentionally empty: this task does not invent barangay coordinates. Import a reviewed dataset before expecting radius, nearby-barangay, or cross-municipality results. Haversine uses mean Earth radius 6371.0088 km. Displayed distance is explicitly straight-line between area centers, **not road distance or distance from a private customer address**. No precise customer coordinates enter the discovery database.

## App integration

- [Discovery component](./src/components/nearby-professionals.tsx): service search, category, administrative scope, radius, combined availability/online/verified/price filters, sorting, expandable search, loading/error/empty states, and the seven requested nonempty discovery sections.
- [Query hook](./src/hooks/use-nearby-professionals.ts): location-dependent RPC, stale-response guards, cancellation/timeouts, and debounced Postgres-change invalidation.
- [Explore](./src/app/explore.tsx) and [Search](./src/app/search.tsx): shared real discovery instead of mock-result fallback.
- [Provider actions](./src/components/provider-actions.tsx) and [public profile](./src/components/public-provider-profile.tsx): real provider/service links and records; UUID routes must not fall back to a fabricated identity.
- [Provider route](./src/app/providers/[id].tsx): separates real UUID records from legacy sample routes.
- [Coverage settings](./src/components/preferred-location-settings.tsx) and [discovery settings](./src/components/provider-discovery-settings.tsx): primary area, coverage, travel limit, home/shop service, persisted availability, and working schedule.
- [Root layout](./src/app/_layout.tsx) mounts existing authenticated session presence; [presence context](./src/contexts/PresenceContext.tsx) prevents stale account indicators after sign-out/account change. Presence is a realtime session signal, not a permanent seeded status or a verification guarantee.
- [Booking](./src/app/book.tsx) passes confirmed area, real service, actual calendar date and service mode. Failed inserts no longer show fake success. [Date helper](./src/lib/booking-schedule.ts) handles local calendar boundaries.
- [PSGC loader](./src/lib/psgc.ts) overlays the verified Sipalay barangay list on fetched province records. The [bundled Sipalay records](./src/data/psgc/sipalay.json) use PSA identifiers.
- [Profile](./src/app/profile.tsx): existing user design changes retained; narrow animation initialization lint correction only.

## Official location data

[PSA Sipalay PSGC](https://psa.gov.ph/classification/psgc/barangays/1804527000) lists city code `1804527000` and the 17 barangays `1804527001` through `1804527017`. The bundled file records that source. Other locations continue using the existing pinned PSA-derived PSGC loader; administrative inclusion does not by itself establish nearby geographic proximity.

## Supabase configuration

1. Inspect actual migration history and schema before applying the new migration after the marketplace, availability, profile creation, and preferred-location migrations. Do not replay the master migration blindly on an existing populated database.
2. Apply [20261130_intelligent_discovery.sql](./supabase/migrations/20261130_intelligent_discovery.sql) to local/staging first. It adds discovery environment controls, provider discovery fields, reviewed area reference points, safe public discovery output, and booking coverage/schedule enforcement. Existing historical bookings remain untouched, but new requests require the new fields and an available service in the professional's schedule. Old clients lacking those fields must be upgraded.
3. `discovery_environment` defaults to `production`. Only on a confirmed isolated local/staging project, use the SQL editor to set its singleton row to `development` or `staging`. This table has no anon/authenticated access. Do not enable demos in production.
4. Review/import reliable public area reference coordinates with source attribution. Public clients can read but cannot modify reference points. Provider-owned coverage uses existing owner-only RLS. Environment and demo-label writes are server-admin restricted. Review all earlier marketplace RLS policies independently; this migration does not claim to fix all historical policies.
5. Enable Supabase Realtime publication for `provider_details`, `profiles`, `services`, `reviews`, and `provider_availability` if allowed by the project's privacy/publication policy. Without publication, explicit refresh and location changes still reload discovery; live external updates are not guaranteed.
6. Keep existing public Supabase URL/key configuration. Admin secrets belong only in the Node seeding environment. Optional `EXPO_PUBLIC_ENABLE_DEMO_DISCOVERY=true` exposes the demo opt-in control in a staging release build; server environment checks still reject production demo discovery.

See [demo setup and roster](./docs/SIPALAY-DEMO.md) for the development-only seed/cleanup commands, per-barangay specializations, and the Git-ignored credential manifest. Hosted seeding requires explicit hostname confirmation and a nonproduction database marker. Never place admin keys or account passwords in public Expo variables or Git.

## Verification and limits

Verification results are recorded after integration below. Existing auth/location tests passed at the initial checkpoint. An initial web export failed while the provider-actions module was still being implemented; it must be rerun after integration.

Not yet verified: hosted signup/trigger behavior, live RLS with independent user JWTs, real GPS hardware, real customer/provider messages/bookings, email delivery, or realtime publication configuration. Optional map discovery was not added because the existing app has no established map integration; list discovery does not depend on a paid map service. Other legacy sample routes outside these shared discovery flows may still contain mock content. No real identities, genuine business images, fake review history, permanent online statuses, or real verification badges are seeded.
