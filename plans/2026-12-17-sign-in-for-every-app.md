# Sign-in for every Remy app: how another app learns who is signed in

- **Status:** proposed
- **Date:** 2026-12-17
- **Owner / Reviewer:** the owner
- **Executor:** an agent

## Goal

Every Remy app signs people in through remy-auth and knows who is signed in, without users, sessions or a sign-in
screen of its own, as [sign-in and permissions](../apps/remy-auth-docs/content/dev/auth.md) promises. Its "Signing in"
section says what is missing: "How another Worker learns who is signed in at remy-auth is not built yet."

## Context and constraints

- **Identity central, relationships local** (owner, 2026-09-25, recorded in the closed
  [auth plan](https://github.com/joeblew999/remy-auth/issues/38)): remy-auth owns identities, sign-in, sessions,
  short-lived tokens with their public keys (JWKS), app registrations, platform roles and the seeded people. Each app
  owns its data and its relations and enforces them itself, with the package's guard and relation engine. A call to
  remy-auth (a service binding) only for a platform role or a question across apps, and refused when it is unavailable.
- So remy-auth is the **sign-in service, not a proxy**: an app's requests never pass through it. A proxy in front of
  every app would make remy-auth part of every request of every app, and its outage every app's outage.
- Today: Better Auth with a one-time code by email, the admin plugin's roles, the session cookie on remy-auth's own
  origin ([apps/remy-auth/src/auth/options.ts](../apps/remy-auth/src/auth/options.ts)). JWT, JWKS and the OAuth
  provider are not installed.
- Mail on a deployment waits for the production domain (Cloudflare Email Service), so nobody signs in on production yet.

## Decisions needed

- [ ] **How an app's requests carry the person**, chosen by survey ([how we work](../apps/remy-auth-docs/content/dev/how-we-work.md#choose-tools-by-survey-not-by-first-find)):
  - **a. Tokens** (recommended, as decided on 2026-09-25): Better Auth's JWT plugin; an app gets a short-lived token
    from remy-auth and checks it itself against remy-auth's JWKS, with no call to remy-auth per request.
  - **b. OAuth/OpenID provider:** remy-auth as an OAuth server and each app a registered client: the standard
    redirects, more to run.
  - **c. One shared cookie** on a common parent domain, checked over a service binding: needs a custom domain, and a
    call to remy-auth on every request.
- [ ] **The production domain**: a custom domain or `workers.dev`. It decides (c) and mail.

## Tasks (for a; revised once decided)

1. [ ] Better Auth's JWT plugin in `apps/remy-auth/src/auth/options.ts`, its public keys served by remy-auth.
2. [ ] App registrations: the origins allowed to ask for a token.
3. [ ] The package: token verification feeding the guard's session (`packages/remy-ui/src/api/`), so an app's
   `policy('session')` and relations work unchanged.
4. [ ] The round trip for an app on another origin: to remy-auth's sign-in, back with a token.
5. [ ] Checks: the consumer fixture (`fixtures/consumer`) signs in through a local remy-auth; an expired, foreign or
   tampered token is refused.
6. [ ] Docs: auth.md's "Signing in" says how an app learns who is signed in.

## Verification

- `vp run ready` and the new-app test; on Previews, an app on another origin signs in through remy-auth's Preview.

## Limitations and follow-ups

- The [Capacitor plan](./2026-12-17-capacitor-mobile-app.md)'s native sign-in builds on this.
