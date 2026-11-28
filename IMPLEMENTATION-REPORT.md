# FixNear implementation progress

> Intelligent Sipalay discovery work is documented in [SIPALAY-IMPLEMENTATION.md](./SIPALAY-IMPLEMENTATION.md). Its deployment and demo-account counts are reported separately; no hosted seeding or GitHub push is implied.

> Subsequent Preferred Location work is documented in [LOCATION-IMPLEMENTATION.md](./LOCATION-IMPLEMENTATION.md). Its location/discovery changes supersede the initial findings below for the homepage header and nearby recommendations. Live migration verification remains pending.

## Status

Phase 1 has local authentication repairs and passing code checks. Live database and account verification are pending. Phases 2–10 are not complete. This is an initial code audit, not a claim that every screen or button has been functionally tested.

## Changes

- [Authentication context](./src/contexts/AuthContext.tsx): removed fabricated sign-in/signup success when Supabase is missing; signup sends names, phone, account type, and optional business details in Auth metadata. Removed unauthenticated profile/provider inserts during email confirmation. Deferred database queries outside the auth callback to avoid lock contention, stabilized refresh callbacks, ignored stale profile responses after account changes, cleared provider state, and bounded profile requests/startup loading.
- [Profile screen](./src/app/profile.tsx): signed-in accounts without profiles can enter their real names and choose Customer or Service Provider, save through a restricted RPC, retry profile loading, or sign out. Database failures are shown rather than treated as successful profile creation.
- [Auth callback](./src/app/auth/callback.tsx): checks for a real session, rejects unconfigured authentication, avoids repeating single-use code exchanges during effect reruns, supports code/token-hash/session-token callbacks, and provides a validated new-password form after recovery verification.
- [Shared validation](./src/lib/auth-validation.ts): registration/recovery role and name validation; password confirmation preserves exact password characters.
- [Profile migration](./supabase/migrations/20261128_autocreate_profiles.sql): revised the existing pending migration. Uses an empty security-definer search path, allows only Customer/Service Provider metadata, creates pending provider details without invented business names or locations, backfills only complete metadata, preserves existing records, and exposes an authenticated profile-completion RPC bound to the caller's confirmed Auth identity. It cannot change an existing account's role.
- [Read-only SQL diagnostics](./supabase/verify-auth.sql): trigger, function privilege, missing-profile, missing-provider, and RLS checks.
- [Focused tests](./tests/auth-validation.test.mjs): metadata, missing names, role escalation rejection, optional fields, provider metadata, and password validation.

No dependencies were installed. Existing layout edits and Vercel configuration were preserved. At the initial implementation handoff, no push or deployment had been performed. The subsequent Git publishing task is authorized separately.

## Verification actually performed

- Baseline `npx.cmd tsc --noEmit`: passed.
- Baseline `npx.cmd expo lint`: passed.
- Updated `npx.cmd tsc --noEmit`: passed.
- `node --test tests/auth-validation.test.mjs`: 7 passed, 0 failed. Node emits a module-format detection warning for the TypeScript import; tests still complete successfully.
- Updated `npx.cmd expo lint`: passed.
- Editor diagnostics for the three modified React files: no errors at the time checked.
- Subsequent pre-commit verification: `npx.cmd expo export --platform web` passed and exported the web app successfully. Generated output is ignored by Git.
- Android, iOS, email delivery, customer/provider logins, migrations, RLS, and real-time flows have not been functionally tested.

PowerShell blocks the `npx.ps1` shim on this machine; `npx.cmd` runs without changing execution policy.

## Supabase setup required to verify Phase 1

1. Inspect the live migration history first. The repository has two differing schema entry points: [legacy schema](./supabase-schema.sql) and the [master migration](./supabase/migrations/20261125_fixnear_complete_marketplace.sql). Do not blindly replay the master migration on a populated project; several earlier migrations create policies without dropping existing ones.
2. Once prerequisite tables/columns are verified, execute [20261128_autocreate_profiles.sql](./supabase/migrations/20261128_autocreate_profiles.sql). This script has **not** been applied or SQL-runtime-tested by the agent.
3. Run [verify-auth.sql](./supabase/verify-auth.sql). Accounts without valid metadata should remain without profiles until explicit completion. Review any other existing Auth signup triggers before enabling signups; this migration replaces only the existing named trigger.
4. Configure Supabase Auth redirect allowlists for the actual web origin's `/auth/callback` route and the development/production native callback URLs produced by Expo Linking. Include the recovery query variant. Keep email confirmation enabled. Configure email delivery and templates. Native fragment-based callbacks and web URL handling still require device/browser validation; token-hash templates can target the callback with `token_hash` and `type`.
5. Retain `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or the existing anon-key fallback). No service-role key is required in the app. No new environment variables were added.

## Manual account tests still needed

Use separate controlled Customer and Service Provider test accounts:

1. Register each role, confirm email, and verify exactly one profile and the appropriate pending provider row.
2. Check business metadata survives confirmation; omitted locations must remain unset.
3. Sign in/out, restart, switch accounts, and verify no prior account profile or provider details appear.
4. Sign in to a legacy account missing its profile; supply real details and verify persistence after restart.
5. Request recovery, follow the link, test mismatched/short passwords, save a valid password, and sign in using it.
6. Test expired links, denied network access, missing Supabase configuration, and retries.
7. Attempt Administrator signup metadata and cross-user RPC/profile writes using controlled test clients. Verify backend restrictions, including earlier policies and triggers, against the live schema.

## Findings for subsequent phases

- [Explore](./src/app/explore.tsx), [nearby professionals](./src/components/nearby-professionals.tsx), and multiple profile/service screens use mock professionals. [Search](./src/lib/search.ts) begins with mock records and can fall back to them. These require real queries and explicit empty/error states.
- [Home header](./src/components/home-header.tsx) starts with an invented location and notification count, offers fictitious preset areas, and contains sample notifications. No PSGC dependent selector or persisted service-area preference exists there.
- [Home](./src/app/index.tsx) uses an artificial refresh delay; discovery sections need shared refresh/query state.
- [Provider profile/dashboard](./src/app/profile.tsx) still initializes sample services and incoming requests. Provider availability is local state in that screen.
- [Bookings](./src/app/bookings.tsx) initializes mock bookings and some actions can announce success without confirming the database mutation. The current shared booking type has only upcoming/completed/cancelled statuses. Database scheduling/coverage validation and the requested booking lifecycle remain outstanding.
- [Messaging](./src/app/messages.tsx) initializes sample conversations. [Bottom navigation](./src/components/bottom-navigation.tsx) always shows the messages dot. Read-state synchronization, deletion, reactions, and secure attachment handling need further work.
- [Presence](./src/contexts/PresenceContext.tsx) exists but is not mounted in the [root layout](./src/app/_layout.tsx). Availability and online presence require independent persisted systems.
- Earlier database policies expose profiles broadly, allow broad participant booking updates, and include public chat-attachment access. Review these before production; this authentication repair does not establish security for all marketplace tables or storage.
- Design-system expansion, dark mode, responsive layouts, PSGC discovery, coverage, scheduling, Request a Fix/quotations, portfolios, verification, reports, blocking, and a full interaction audit remain to be implemented and tested.

The next phase gate is live authentication/profile verification. Compilation and validation unit tests alone do not establish a working Supabase deployment.
