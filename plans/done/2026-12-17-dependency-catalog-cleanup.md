# Dependency Catalog Cleanup & Alignment

- **Status:** done
- **Date:** 2026-12-17
- **Owner / Reviewer:** Owner
- **Executor:** Agent

## Goal

Clean up the uncommitted `vitest` / `vite-plus` catalog changes, keep `pnpm-workspace.yaml` formatting consistent, and document/align closely coupled package families (`@tanstack/*`, `@orpc/*`, `better-auth`/`auth`) so upgrades stay predictable and don't introduce duplicate-copy or SSR type issues.

## Context and constraints

- All workspace versions live once in `pnpm-workspace.yaml` (`catalog:`) and are referenced as `"catalog:"` in each `package.json`.
- Runtime versions are pinned in `.node-version` (`26.15.0`) and `package.json` `devEngines` (`pnpm` `12.14.0`).
- `vite-plus` manages `vite` and `vitest`; current catalog pins are `vite-plus: '1.11.0'`, `vite: 'npm:@voidzero-dev/vite-plus-core@8.4.4000'`, `vitest: '5.1.2'`, and `@vitest/coverage-v8: '5.1.2'`.
- Current uncommitted diff touches `package.json`, `pnpm-workspace.yaml`, and `pnpm-lock.yaml`:
  - Keeps `vitest: 'catalog:'` in root `devDependencies` (matching `packages/create/templates/app/package.json` and `fixtures/consumer/files/package.json`).
  - Uses consistent single quotes across all `catalog:` entries in `pnpm-workspace.yaml`.
  - Sets `overrides.vitest@*` to `'catalog:'`.
  - Removes `peerDependencyRules` and includes `minimumReleaseAgeExclude` entries for `vite-plus@1.11.0` and `@voidzero-dev/vite-plus-core@8.4.4000`.
- `overrides` in `pnpm-workspace.yaml` enforce single copies for `react`, `react-dom`, `@tanstack/query-core`, `@tanstack/react-query`, `@tanstack/react-start`, `@tanstack/react-router`, `mdast-util-to-markdown`, `vite@*`, and `vitest@*`.

## Decisions needed

- [x] **Keep or revert root `vitest` in `package.json` `devDependencies`?** **Keep.** Both `packages/create/templates/app/package.json` and `fixtures/consumer/files/package.json` already declare `"vitest": "catalog:"` alongside `"@vitest/coverage-v8": "catalog:"`, and `apps/remy-auth-docs/content/dev/tooling.md` expects `vp migrate` to re-pin `vite-plus`, `vite`, and `vitest` together.
- [x] **Upgrade vs. hold `@tanstack/*` alignment:** **Hold for a dedicated upgrade PR.** Keep this cleanup pass isolated from framework version bumps while the `vite-plus` `1.11.0` / `vitest` `5.1.2` bump is still being validated.

## Tasks

1. [x] **Reconcile uncommitted `vitest` / `vite-plus` diff** in `pnpm-workspace.yaml`:
   - Preserved the concurrent bump to `vite-plus: '1.11.0'` (`@voidzero-dev/vite-plus-core@8.4.4000`), `vitest: '5.1.2'`, and `@vitest/coverage-v8: '5.1.2'` (and removal of `peerDependencyRules` / addition of `minimumReleaseAgeExclude`).
   - Restored consistent single-quoted formatting across `catalog:` entries in `pnpm-workspace.yaml`.
   - Verified via `git grep` that no tracked source files import `'vitest'` directly; keeping root `devDependencies.vitest` per the resolved decision above.
2. [ ] **Align `@tanstack/*` router/start family** in `pnpm-workspace.yaml`:
   - Bump/align `@tanstack/react-start` (`1.168.58`), `@tanstack/react-router` (`1.170.39`), `@tanstack/react-router-ssr-query` (`1.167.3`), and `@tanstack/react-router-devtools` (`1.167.2`) together when upgrading.
   - Keep `@tanstack/query-core`, `@tanstack/react-query`, and `@tanstack/react-query-devtools` pinned at the same version (`5.103.2` currently).
3. [x] **Document coupled bump groups** with short comments in `pnpm-workspace.yaml`:
   - `@orpc/*` (`2.0.0-beta.42` — bump together)
   - `@tanstack/query-core`, `react-query`, `react-query-devtools` (`5.103.2` — bump together)
   - `@tanstack/react-start`, `react-router`, `react-router-ssr-query`, `react-router-devtools` (keep aligned)
   - `better-auth` + `auth` (`1.7.6` — bump together)
   - `react` + `react-dom` (`19.3.1` — bump together)
   - `tailwindcss` + `@tailwindcss/vite` (`4.3.3` — bump together)
   - `fumadocs-core` + `fumadocs-ui` (`16.15.14` — bump together)
4. [x] **Re-sync lockfile** with `pnpm install --frozen-lockfile` (or `vp install --frozen-lockfile`) in a shell with `node`/`pnpm` on PATH. (Passed.)
5. [x] **Run full validation** (`vp run ready`, plus `vp run test:browser` if `@tanstack/*` versions change). (`vp check --fix && vp run ready` passed: 18/18 tasks, 51/51 unit tests, 459 files formatted, 0 lint/type errors in 303 files.)

## Verification

- `git diff pnpm-workspace.yaml package.json` shows consistent quoting and only intentional changes.
- `vp install --frozen-lockfile` succeeds cleanly.
- `vp run ready` passes.
- If `@tanstack/*` versions were updated: `vp run test:browser` and `vp run test:docs` pass with no hydration/SSR errors.

## Limitations & Follow-ups

- Do not upgrade `@orpc/*` out of beta or bump major versions (`typescript`, `vite-plus`, `wrangler`, `react`) as part of this cleanup; handle major upgrades in separate plans.
- Check whether `apps/remy-auth/package.json` still needs both `auth` and `better-auth` separately or if `auth` is strictly the CLI devDependency.
