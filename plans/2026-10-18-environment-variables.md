# Environment variables: every default once in .env, read only where a tool starts, names checked

- **Status:** proposed
- **Date:** 2026-10-18
- **Owner / Reviewer:** the owner
- **Executor:** an agent
- **Moved from:** [GitHub issue #45](https://github.com/joeblew999/remy-auth/issues/45), 2026-12-17, its text unchanged but for the links

## Why

The settings our tools read from environment variables are spread over 17 files (27 reads in code, more in task commands). Each default (`4173`, `4174`) is typed out about eight times, and nothing connects the names: rename one and nothing notices until a check knocks on the wrong port. The goal: **every default written once, each variable read only where a tool starts, and a check that ties the names together**, with standard tools only.

**Do after [the 0.17.1 plan](./2026-10-18-upgrade-0.17.1.md)** (it fixes the upgrade from 0.16.0; this changes the upgrade again).

## The facts (checked 2026-10-18, read-only)

**Who reads what today**

| Kind of file | Variables |
| --- | --- |
| Vite configs' task commands (root, app, docs, blank app ×2) | `PREVIEW_PORT`, `DOCS_PREVIEW_PORT` (default in each command), `CI`; `cache.env` lists `CHECK_LOCALES`, `COLOR_SCHEME` |
| Playwright setup (`remy-ui/src/playwright.ts`, `docs/playwright.config.js`) | `TEST_TARGET`, `TEST_BASE_URL`, `PREVIEW_PORT` (own `?? '4173'`), `PLAYWRIGHT_WORKERS`, `COLOR_SCHEME`, `CI` |
| Checks (`checks.ts`, `build.checks.ts`, `build-boundaries.checks.ts`, the app's `tests/people.ts`) | `TEST_TARGET`, `CHECK_LOCALES`, `COLOR_SCHEME` |
| CLI (`remy-cli`: `config.ts`, `test.ts`, `docs.ts`, `upgrade.ts`, `cloudflare.ts`, `observe.ts`, `shots.ts`) | `PREVIEW_PORT`, `DOCS_PREVIEW_PORT` (own defaults in `config.ts`), `TEST_BASE_URL`, `DOCS_TEST_URL`, `GITHUB_TOKEN`, `CLOUDFLARE_*`, `TMPDIR`; reads `.env` with Vite's `loadEnv` already |
| Scripts (`run.sh`, `ci.yml`) | set ports and tokens for what they start |
| Set by others, read by us | `CI` (GitHub), `WORKERS_CI_COMMIT_SHA`, `CLOUDFLARE_ENV`, `CLOUDFLARE_ACCOUNT_ID` (Cloudflare's builds), `VITEST` (the test runner) |

**`.env` today:** `apps/remy-auth/.env` and the blank app's, committed, public: `VITE_DEPLOY_ORIGIN`, `VITE_DOCS_ORIGIN`. The docs have none. `remy upgrade` copies the blank app's `.env` only when an app has **none**: it never adds lines to an existing one.

**Wrangler and `.env`** ([Cloudflare's docs](https://developers.cloudflare.com/workers/local-development/environment-variables/)): in local runs Wrangler loads `.env` into the Worker's `env`, unless `.dev.vars` exists or `secrets.required` lists what to load. remy-auth declares `"secrets": { "required": ["BETTER_AUTH_SECRET"] }`, so nothing else leaks. **The blank app declares nothing**, so its Worker gets every line of `.env` locally today (the public origins; after this plan, the ports too).

**Redundant variables**
- `TEST_TARGET` is always set together with `TEST_BASE_URL` (`remy test remote`, `remy docs test remote`): "remote" means exactly "`TEST_BASE_URL` is set". One variable too many, read in 7 files.
- `DOCS_TEST_URL` is a second name for the docs' origin to test; `remy test remote [origin]` already takes the origin as an argument.
- `PLAYWRIGHT_WORKERS` repeats Playwright's own `--workers` flag (how-we-work.md tells agents to set it).

**What does not work:** passing "live or local?" through Playwright's `metadata`. The checks decide it at file level (`test.skip(!local, …)`), where only a custom `test` export from remy-ui could reach `metadata`: one more import everywhere. Playwright's own docs pass settings to tests through environment variables, so the checks keep reading the one variable that says so.

## The plan

- [ ] **1. Fewer variables.** `TEST_TARGET` goes (remote = `TEST_BASE_URL` is set); `DOCS_TEST_URL` goes (`remy docs test remote [origin]`, as `remy test remote`); `PLAYWRIGHT_WORKERS` goes (`--workers`, passed through `vp run`: confirm it passes, as `--shard` does). What stays of ours: `PREVIEW_PORT`, `DOCS_PREVIEW_PORT`, `TEST_BASE_URL`, `CHECK_LOCALES`, `COLOR_SCHEME`, `GITHUB_TOKEN`.
- [ ] **2. Every default once, in the app's `.env`** (Vite's standard file, already committed): `PREVIEW_PORT=4173`, `DOCS_PREVIEW_PORT=4174`, each line saying what it is for and which tool reads it. The docs read the same app `.env` (one file per app). A developer's own values go in `.env.local` (git ignores it); a variable set in the shell still wins, as in Vite and Node.
- [ ] **3. Each tool reads it the standard way, at its front door, with no defaults of its own:**
  - Vite configs' task commands: Vite's `loadEnv`, then `--port ${env.PREVIEW_PORT}`;
  - Playwright's setup: Node's built-in `process.loadEnvFile('.env')` (only if it exists);
  - the CLI: through its `config.ts` only (`test.ts`, `docs.ts`, `upgrade.ts` stop reading directly);
  - the checks: read only `TEST_BASE_URL`, `CHECK_LOCALES`, `COLOR_SCHEME`, never a default.
  A value missing where it is required stops with one sentence naming the variable and the `.env` line.
- [ ] **4. The blank app's Wrangler declares its secrets** (`"secrets": { "required": [] }`, as remy-auth does with its one), so `.env` never reaches its Worker. Confirm Wrangler takes an empty list as "load nothing"; otherwise `CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV=false` in its local tasks.
- [ ] **5. `remy upgrade` adds the lines an app's `.env` is missing** from the release's blank app, and never changes a line the app has. **A must:** without it, the first release that adds a variable breaks every app that upgrades (the same trap as [the 0.17.1 plan](./2026-10-18-upgrade-0.17.1.md)).
- [ ] **6. One unit check ties the names together** (`vp run ready`), refusing:
  - a name a front door reads that `.env` does not define and the list of variables set by others does not name;
  - a line in `.env` nothing reads;
  - a `process.env` read of one of our names outside the front doors;
  - a `.env` line that looks like a secret (`*SECRET*`, `*TOKEN*`, `*PASSWORD*`, `*KEY*`): `.env` is committed and public.
  The list of variables set by others (GitHub's, Cloudflare's, the test runner's) is written once, each with who sets it.
- [ ] **7. Docs:** run-and-test.md / tooling.md: the variables, where their defaults live, and how to override one (`.env.local` or the shell); how-we-work.md's `PLAYWRIGHT_WORKERS` line becomes `--workers`.

## Proof

- `vp run ready`, `vp run ci` and the new-app test pass.
- Changing `PREVIEW_PORT` in `.env` alone moves the server and the checks together; setting it in the shell overrides the file.
- Renaming a variable in `.env` only: the unit check fails, naming the file that still reads the old name.
- An app made from the previous release, upgraded: its `.env` gains the new lines, keeps its own origins, and its checks pass.
- The blank app's Worker, run locally, has none of `.env`'s lines in `env`.
- An independent review before the release.

## Not in this plan

Cloudflare secrets (Wrangler's, the owner's), the app's own `VITE_` values (unchanged), CI's stages ([the CI plan](./2026-10-18-ci-checks-then-deploy.md)).

---

## Corrections from the independent plan review (2026-10-18)

Confirmed by the review: `TEST_TARGET` is always set with `TEST_BASE_URL`; `secrets: { required: [] }` loads nothing from `.env` (wrangler cli.js:185422); a shell value wins over both Vite's `loadEnv` and Node's `process.loadEnvFile` (tested); `vp run` forwards `--workers` like `--shard` (tested). These change the plan above:

- [ ] **Step 3: one reader, not two.** Vite's `loadEnv` reads `.env.local`; Node's `process.loadEnvFile('.env')` does not (tested: `.env.local` with `PREVIEW_PORT=5555` gave 5555 to one and 4173 to the other), so the plan's own override would start the server on one port and the checks on another. Use **Vite's `loadEnv` everywhere** (the Playwright configs and the CLI too), with prefix `''` and one fixed mode; it is already a dependency. The CLI's `config.ts` loads only `VITE_` names today, so it must widen.
- [ ] **Step 3 doesn't reach existing apps:** upgrade copies the blank app's `vite.config.ts` only when the app's has no `run:` (upgrade.ts:162), and every 0.17 app has one. Say where apps get the new task commands from, and whether step 6's check runs in apps.
- [ ] **Step 5 depends on [the 0.17.1 plan](./2026-10-18-upgrade-0.17.1.md)'s hand-over:** the code that adds `.env` lines runs in the old installed CLI, and this release is itself the first to add variables.
- [ ] **Keep `PLAYWRIGHT_WORKERS`:** `vp run ci --workers 2` reaches only the last part (`test:audits`, overriding its `--workers=1`); the parts before get nothing (tested). how-we-work.md:323 relies on the variable for the whole run.
- [ ] **Dropping `TEST_TARGET` can silently hit production:** apps copy remy-auth's `tests/people.ts:15` (`local = TEST_TARGET !== 'remote'`) into their own tests, which upgrade never touches; if the CLI stops setting it, their local-only checks (new accounts, the mail capture) run against production. Either remy-ui exports `remote`/`local` and the CLI keeps setting `TEST_TARGET` for one release, or this step goes.
- [ ] **Step 6's check contradicts itself:** `CHECK_LOCALES`, `COLOR_SCHEME`, `TEST_BASE_URL`, `GITHUB_TOKEN` are neither in `.env` nor set by others, so it would refuse them: add a third list, *optional, no default*. For "no reads outside the front doors", use oxlint's own `node/no-process-env` rule (oxlint 1.88), off in the front-door files, instead of custom code.
- [ ] **Step 4 is incomplete:** `secrets` is not inherited by Wrangler environments (wrangler cli.js:21036), so the blank app's `env.staging` needs its own; the docs' Wrangler configs need it too. Prove with both `vp dev` and `vp run preview`.
- [ ] **Paths:** the docs' Playwright config should read `DOCS_PREVIEW_PORT` directly (today the task renames it to `PREVIEW_PORT`); in remy-auth the docs are their own app (`apps/remy-auth-docs`), so name the exact `.env` the docs read.

**Order:** last, as 0.18.0, after [the 0.17.1 plan](./2026-10-18-upgrade-0.17.1.md) (the hand-over) and [the CI plan](./2026-10-18-ci-checks-then-deploy.md); an independent review before the release.
