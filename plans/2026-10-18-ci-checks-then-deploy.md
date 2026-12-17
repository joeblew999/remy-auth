# CI: checks nobody can skip, then publish and deploy

- **Status:** in-progress
- **Date:** 2026-10-18
- **Owner / Reviewer:** the owner
- **Executor:** an agent
- **Moved from:** [GitHub issue #43](https://github.com/joeblew999/remy-auth/issues/43), 2026-12-17, its text unchanged but for the links

## The problem

Today a push to `main` is checked only by the push hook on the machine that pushes (`vp run ci`). That hook can be skipped (`VP_GIT_HOOKS=0`), and it was, all through the session of 2026-10-18. GitHub runs no checks on a push to `main` (the checks job has `if: github.event_name != 'push'`), and Cloudflare deploys every push whatever the checks say. So nothing that can't be skipped stands between a push and production.

## What runs when (best practice), and the changes

| Stage | Best practice | Today | Change |
| --- | --- | --- | --- |
| Each commit | formatting and lint on the changed files, seconds | `vp staged` | none |
| Before a push | quick checks only | full `vp run ci` (2–5 min) | step 3 |
| On GitHub, every push to main | the full checks, every time: the one source of truth | skipped | step 1 |
| Publish (packages) | after the checks pass | release job, does not wait | step 2 |
| Deploy (Cloudflare) | only after the checks pass | every push, at once | step 4 |
| After a deploy | a quick smoke test on the live site | `remy test live` exists, run by hand | step 5 |

## Steps

- [x] **1. GitHub runs the full checks on every push to main.** Remove the checks job's `if: github.event_name != 'push'` in `.github/workflows/ci.yml`. They already run in parallel (ready, browser 1–3/3, docs, audits) with Vite Plus's task cache restored between runs.
- [x] **2. Publishing waits for the checks.** The release job gets `needs: checks`, so a package is never published from a commit that failed.
- [ ] **3. The push hook becomes quick.** `.vite-hooks/pre-push` (root and blank app) runs `vp run ready` instead of `vp run ci`; the browser checks run on GitHub. `vp run ci` stays the same command, here and on GitHub, for anyone who wants the full run before pushing.
- [ ] **4. Deploy only after the checks pass. Owner's decision, one of:**
  - **a. Deploy from GitHub:** after the checks, a job runs the app's and the docs' `deploy` scripts (`wrangler`, the migrations first). Needs a Cloudflare API token stored as a GitHub secret (creating it is the owner's), and Cloudflare's own builds for main turned off (they stay on for branch Previews).
  - **b. Branches:** work goes on a branch; its Preview deploys and GitHub checks it; it is merged to main only when green. Cloudflare keeps deploying main as now.
- [ ] **5. Smoke test after each deploy.** `remy test live` against production once the deploy is done (in the deploy job for 4a; a job after the merge for 4b), its result on the run.
- [ ] **6. Docs.** how-we-work.md's flow table and run-and-test.md say what runs at which stage; `vp run fix` for COMMANDS.md.

## Proof

A push with a failing check (on a throwaway branch or with a deliberately broken check, reverted) shows GitHub's checks failing and nothing published or deployed; a good push shows checks, then publish, then deploy, then the smoke test, in that order on one run.

## Not in this plan

Anything about the checks themselves (the flaky language-menu test is separate).

---

## Corrections from the independent plan review (2026-10-18)

The review confirmed the facts (ci.yml:41's `if`, the release job's missing `needs`, both hooks running `vp run ci`, `VP_GIT_HOOKS=0`). These change the plan above:

- [ ] **Step 3 would remove browser checks from every app:** the blank app's workflow runs only on `pull_request` and `workflow_dispatch`, and `remy upgrade` only retags it. So in the same release: the blank app's workflow gets `push: branches: [main]`, and upgrade **replaces** the app's workflow with the blank app's. That reaches apps only once upgrade hands over to the new CLI ([the 0.17.1 plan](./2026-10-18-upgrade-0.17.1.md)).
- [ ] **Step 4's options corrected:**
  - **4a:** Workers Builds has no "off for main, on for Previews" switch: the documented way is the production deploy command becoming `wrangler versions upload`, which drops the migrations in our `deploy` script (GitHub would have to run them) and needs a Cloudflare token as a GitHub secret.
  - **4b:** is enforced only with a GitHub ruleset requiring the checks (not named), and ci.yml runs no checks on a branch push without a pull request.
  - Both reverse owner decisions recorded 2026-10-18 (run-and-test.md:138 "nothing of ours uploads code"; how-we-work.md:225 "no pull requests of ours, auto-merge or branch rules"): the plan must say which it reverses.
  - **New 4c (recommended by the review):** Cloudflare's production branch becomes `production`; after the checks pass, a GitHub job runs `git push origin HEAD:production` (fast-forward only, `concurrency: deploy`). Cloudflare's builds, deploy scripts and migrations stay; no Cloudflare token on GitHub; works from cloud sessions. To prove once: that a push made with GitHub's token still triggers Cloudflare's GitHub App.
- [ ] **Step 5 races the deploy:** Cloudflare deploys on its own schedule. Poll `/healthz` until its build stamp names `$GITHUB_SHA`, then `remy test live`; put that wait in the Proof.
- [x] **Step 2 misses the new-app test:** it runs only inside the local `vp run release`. Add a `new-app` job on GitHub (remy-auth only), and update the unit check that ties the matrix to the `ci` script.
- [ ] **Proof adds:** an upgraded app gets the push trigger; two quick pushes deploy in order; what happens when a (noisy) Lighthouse audit is flaky now that audits gate deploys.

**Order:** steps 1–2 plus the new-app job first (remy-auth only, no release needed); steps 3–5 and the deploy decision after [the 0.17.1 plan](./2026-10-18-upgrade-0.17.1.md).

---

## Pull requests, today (checked 2026-10-18)

- A pull request runs every check, the new-app test and the upgrade test; the release job does not run, so nothing is published from one.
- Cloudflare builds the pull request's branch as a Preview (`https://<branch>-remy-auth.gedw99.workers.dev`, its own D1 databases) as soon as it is pushed, without waiting for the checks: a copy to look at, never the live site.
- Merging is a push to main: everything a push does.
- **The gap against best practice:** nothing stops a red pull request from being merged. The usual fix (a ruleset requiring the checks) would also block direct pushes to main, which the owner chose to keep; **4c closes it where it matters**: a red merge fails main's checks, so `production` does not move and the live site never gets it.
- **Unknown, to check before stage 3:** Dependabot's pull requests get a limited token; whether it reads GitHub Packages (the `upgrade` and `new-app` jobs need it).
