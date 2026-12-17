# Capacitor Mobile App (Worker URL + Native Auth & Plugins)

- **Status:** proposed
- **Date:** 2026-12-17
- **Owner / Reviewer:** Owner
- **Executor:** Agent

## Goal

Ship iOS and Android apps for `remy-auth` using **Capacitor** pointing at the live Cloudflare Worker URL (`https://remy-auth.gedw99.workers.dev`), keeping UI/route/bug-fix releases on normal `main` deploys while implementing native-only capabilities (Google & Apple sign-in via ID tokens, camera, push notifications, sharing, and location) through Capacitor plugins.

## Context & Constraints

- **WebView target:** Live Worker URL (`remy-auth`) rather than bundled static assets (`capacitor://localhost`), so SSR, cookie sessions, and CSP nonces stay same-origin and non-native updates ship without App Store review delays.
- **Current auth state (`apps/remy-auth/src/auth/options.ts`):** Only `emailOTP` (hashed OTP, no passwords), `admin`, and `tanstackStartCookies()` are configured. `socialProviders` are not configured yet.
- **Session policy:** Cookie-based sessions (7 days, refreshed daily, `cookieCache: { enabled: false }`), rate limits stored in D1.
- **Environment policy:** `apps/remy-auth/src/auth/environment.ts` governs dev/staging/prod behavior; unknown environments default to production with conveniences off.
- **Related plan:** [Sign-in for every Remy app](./2026-12-17-sign-in-for-every-app.md) covers how other apps learn who is signed in; this plan's native Google/Apple sign-in builds on it.
- **Secrets:** Managed via NodeWarden / `fnox.toml` and Wrangler Worker secrets (never committed).
- **Contract-first API:** New backend endpoints (e.g., push device registration) belong in `packages/remy-auth-contract` (oRPC + OpenAPI) and D1 migrations under `apps/remy-auth/migrations/`.

## Architecture Mapping

| Capability | Approach |
| --- | --- |
| Google & Apple sign-in | Native sign-in plugins (never inside WebView; Google blocks embedded WebViews, Apple requires Sign in with Apple on iOS when offering Google). Exchange native ID tokens with Better Auth (`signIn.social({ provider, idToken })`). |
| Camera | `@capacitor/camera`; upload media via presigned URL or oRPC endpoint. |
| Push notifications | `@capacitor/push-notifications` (APNs/FCM); register tokens per user in D1 via `remy-auth-contract`; send from Worker via `fetch` (FCM HTTP v1 / APNs JWT). |
| Sharing | `@capacitor/share` for native iOS/Android share sheet. |
| Location | `@capacitor/geolocation` for foreground GPS coordinates and permissions. |

## Secrets (names only)

Values live in NodeWarden (`mise run vault:set NAME` in the `nodewarden` repo) and are wired into `fnox.toml` + Wrangler Worker secrets (`wrangler.jsonc` / `wrangler secret put`). Never commit values.

| Phase | Secret Name | NodeWarden Provider / Folder | Purpose |
| --- | --- | --- | --- |
| Existing | `BETTER_AUTH_SECRET` | `project` (`Remy Sport/Dev`) | Better Auth signing/hashing secret |
| Phase 1 | `GOOGLE_CLIENT_ID` | `project` (`Remy Sport/Dev`) | Google OAuth web client ID |
| Phase 1 | `GOOGLE_CLIENT_SECRET` | `project` (`Remy Sport/Dev`) | Google OAuth web client secret |
| Phase 1 | `GOOGLE_IOS_CLIENT_ID` | `project` (`Remy Sport/Dev`) | Google iOS client ID (native ID-token verification) |
| Phase 1 | `GOOGLE_ANDROID_CLIENT_ID` | `project` (`Remy Sport/Dev`) | Google Android client ID (native ID-token verification) |
| Phase 1 | `APPLE_CLIENT_ID` | `project` (`Remy Sport/Dev`) | Apple Services ID (web Sign in with Apple) |
| Phase 1 | `APPLE_CLIENT_SECRET` | `project` (`Remy Sport/Dev`) | Apple client secret JWT (generated from `.p8` key, Team ID, Key ID) |
| Phase 1 | `APPLE_APP_BUNDLE_IDENTIFIER` | `project` (`Remy Sport/Dev`) | Native iOS bundle ID (`appBundleIdentifier` for Better Auth) |
| Phase 3 | `APNS_AUTH_KEY` | `project` (`Remy Sport/Dev`) | Apple Push Notifications `.p8` private key |
| Phase 3 | `APNS_KEY_ID` | `project` (`Remy Sport/Dev`) | APNs Key ID |
| Phase 3 | `APNS_TEAM_ID` | `project` (`Remy Sport/Dev`) | Apple Developer Team ID |
| Phase 3 | `FCM_SERVICE_ACCOUNT_JSON` | `project` (`Remy Sport/Dev`) | Firebase service account JSON for FCM HTTP v1 |

Camera, Sharing, and Location require **no backend secrets**—only native iOS/Android permissions and plugins.

## Decisions Needed

- [ ] **iOS bundle ID & Android package name** (needed for Apple `appBundleIdentifier`, Google OAuth client IDs, APNs, and FCM).
- [ ] **Account linking policy** when an existing verified `emailOTP` user signs in with Google or Apple using the same email.
- [ ] **Location scope:** foreground-only or background tracking (background needs extra native configuration and App Store justification).
- [ ] **Push token storage:** identity DB (`DB`) vs. app DB (`DEMO_DB` or dedicated table) — recommend a dedicated table in `DB` if push belongs to `remy-auth` itself, or in the consuming app's DB otherwise.
- [ ] **Repository placement:** Capacitor shell inside `apps/mobile` (workspace package) vs. a separate repo.

## Tasks

### Phase 1: Native ID-Token Auth in `remy-auth`
1. [ ] Add `google` and `apple` `socialProviders` to `authOptions()` in `apps/remy-auth/src/auth/options.ts`, accepting credentials via `AuthDeps`.
2. [ ] Pass Google/Apple client IDs, secrets, and Apple `appBundleIdentifier` from `env` in `apps/remy-auth/src/auth/auth.server.ts`.
3. [ ] Register required secret names in `apps/remy-auth/wrangler.jsonc` (`secrets.required` and `previews` where appropriate) and document their NodeWarden keys in `fnox.toml`.
4. [ ] Configure Better Auth trusted account linking according to the resolved decision above.
5. [ ] Update `apps/remy-auth/src/auth/sign-in.tsx` to detect native Capacitor context and invoke native Google/Apple sign-in plugins instead of web redirects, falling back cleanly to `emailOTP` on web or unsupported platforms.
6. [ ] Add unit tests in `tests/unit/auth.unit.spec.ts` verifying `socialProviders` configuration and safe defaults when credentials are absent.

### Phase 2: Capacitor Shell (Live Worker URL)
7. [ ] Scaffold Capacitor with `server.url` configured per environment (production Worker URL, staging preview URL for internal builds, local dev URL for debugging).
8. [ ] Configure safe-area insets (`env(safe-area-inset-*)`), keyboard behavior, splash screen, and native back-navigation handling.
9. [ ] Wire native Google and Apple sign-in plugins with deep-link / associated domain configuration.
10. [ ] Verify App Store compliance for native features and web-wrapper review guidelines.

### Phase 3: Native Device Plugins
11. [ ] Add `@capacitor/camera` integration and upload flow behind a thin feature-detection helper in the frontend.
12. [ ] Add `@capacitor/share` helper (falling back to Web Share API / clipboard on desktop/web).
13. [ ] Add `@capacitor/geolocation` helper with clear permission prompts and error states.
14. [ ] Add push notification registration:
    - D1 migration for device push tokens
    - Contract routes in `packages/remy-auth-contract` (register / unregister token)
    - Worker sender utility (FCM HTTP v1 / APNs JWT)
    - Client registration with `@capacitor/push-notifications` after sign-in

### Phase 4: Docs & Cleanup
15. [ ] Update `apps/remy-auth-docs/content/dev/auth.md` with Google/Apple ID-token setup and environment variables.
16. [x] `plans/` is where plans live, replacing GitHub issues: done 2026-12-17 ([the rule](../apps/remy-auth-docs/content/dev/how-we-work.md#plans)).

## Verification

- `vp run ready` passes after Phase 1 and Phase 3 changes.
- `vp run test:browser` passes on web (email OTP still works, no regressions when Capacitor bridge is absent).
- On a real iOS device (and TestFlight):
  - Sign in with Apple returns an ID token and creates a Better Auth session cookie on the Worker origin.
  - Sign in with Google returns an ID token and resolves to the same account when email matches (per linking decision).
  - Camera, Share, Geolocation, and Push registration each prompt properly and succeed.
- Confirm UI-only push to `main` appears inside the installed app on reload without a store update.

## Limitations & Follow-ups

- Offline cold-start support is not included in the live Worker URL approach; add service-worker caching or bundled fallback UI in a follow-up plan if needed.
- `apps/remy-auth/src/api/origins.ts` does not need `capacitor://localhost` while loading the live Worker origin; revisit if moving to bundled assets later.
