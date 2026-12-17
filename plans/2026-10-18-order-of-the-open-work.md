# The order of the CI, 0.17.1 and environment plans

- **Status:** in-progress
- **Date:** 2026-10-18
- **Owner / Reviewer:** the owner
- **Executor:** an agent
- **Moved from:** [GitHub issue #46](https://github.com/joeblew999/remy-auth/issues/46), 2026-12-17, its text unchanged but for the links

The order of the open work, and why. The details live in each plan (with the independent plan review's corrections at the end of each); this plan holds only the order. Tick a stage when it is pushed, released where it says so, and checked on GitHub and Cloudflare after the push.

## The one root cause behind the order

`remy upgrade` runs the version of remy-cli an app already has installed, so any change to what the upgrade does reaches apps one release late. [The 0.17.1 plan](./2026-10-18-upgrade-0.17.1.md) fixes that first (the upgrade hands over to the new version's CLI); [the CI plan](./2026-10-18-ci-checks-then-deploy.md)'s and [the environment plan](./2026-10-18-environment-variables.md)'s changes for apps build on it.

## The stages

- [x] **1. GitHub checks every push, and publishing waits for them** ([the CI plan](./2026-10-18-ci-checks-then-deploy.md) steps 1–2, plus a `new-app` job on GitHub). remy-auth only, no release. First, so that every release after it is published only from a commit GitHub's checks passed. **Done in d41e6b0:** GitHub run 39128594092 ran all 7 jobs in parallel (3 min 18 s); the release started 2 s after the last one passed; Cloudflare deployed both Workers.
- [x] **2. 0.17.1: the upgrade fixed for good** ([the 0.17.1 plan](./2026-10-18-upgrade-0.17.1.md), all of it). The hand-over to the new version's CLI; the two-step note for apps on 0.16.0; `remy upgrade`'s `gh`, install and cleanup fixes; remy-ui's docs words shipped; the "upgrade from the previous release" job on GitHub; delete `@joeblew999/create@0.16.0`. Released as 0.17.1, its upgrade proved on an app made at 0.16.0. **Done: [v0.17.1](https://github.com/joeblew999/remy-auth/releases/tag/v0.17.1) (a81e572).** GitHub's upgrade job upgrades an app made from the latest published release with `vp create` and passes its `vp run ready` on every push (run 39135290763: from 0.17.0, 25 s). Getting it green found and fixed four bugs a real user would have hit: `vp create @joeblew999:app` never worked against GitHub Packages; the upgrade's migrator command; upgraded apps' docs left on the old remy-ui; upgrades failing wherever CI is set. An independent review before the release; its findings fixed. Not done, in [the 0.17.1 plan](./2026-10-18-upgrade-0.17.1.md): the proof from 0.16.0, and deleting `create@0.16.0` (the owner's).
- [ ] **3. Deploy only after the checks pass** ([the CI plan](./2026-10-18-ci-checks-then-deploy.md) steps 3–6). The quick push hook; the blank app's workflow runs on a push and the upgrade replaces an app's workflow with it; deploys wait for the checks (**owner's decision: 4a, 4b or 4c**; recommended 4c, a `production` branch GitHub moves forward after the checks, which keeps the 2026-10-18 rules of no pull requests and nothing of ours uploading code); the smoke test once the deploy is live. Released with the next version, since apps get it through the upgrade.
- [ ] **4. 0.18.0: environment variables** ([the environment plan](./2026-10-18-environment-variables.md), revised by the review). Every default once in `.env`, read with Vite's `loadEnv` wherever a tool starts, the names checked; the upgrade adds missing `.env` lines; the blank app's Wrangler declares its secrets. An independent review before the release.

## Every stage

- `vp run ready` after each change; `vp run ci` (and the new-app test where packages change) before the push.
- After the push: GitHub's run and Cloudflare's builds checked, the result reported.
- A release only with an independent review first (stages 2, 3, 4).

## Not in this plan

The split of remy-ui into one package per job, the flaky language-menu test, the MCP server for calling the API: separate, later, each written up as its own plan first.

---

## Next (written 2026-10-18, end of day)

**Stage 3 is next.** In plain words: today a push to main starts GitHub's checks (~3 min) and Cloudflare's deploy (~1 min) at the same moment, so a commit that fails its checks is already live. Stage 3 makes the live site wait: push → checks → deploy → a smoke test on the live site.

Before starting it:
1. **The owner's decision: how deploys wait ([the CI plan](./2026-10-18-ci-checks-then-deploy.md) step 4).** Recommended **4c**: Cloudflare deploys a `production` branch, which GitHub moves up to a commit only after its checks pass ("a bookmark of what is live"). Pushing to main, no pull requests and Cloudflare's own builds all stay as they are. First step once decided: prove that Cloudflare deploys when GitHub's token moves that branch.
2. **Check Dependabot's token** ([the CI plan](./2026-10-18-ci-checks-then-deploy.md)): whether the `upgrade` and `new-app` jobs can read GitHub Packages on Dependabot's pull requests. If not, its pull requests show red for reasons not theirs; decide how those jobs behave there before stage 3.
3. **Owner's idea, undecided: Previews for our own visible changes.** Cloudflare makes a Preview for every pushed branch in about a minute. Option: work that changes what people see (pages, layout, text) goes to a branch first, the owner looks at its Preview, then it goes on main; everything else straight to main. Needs GitHub's "automatically delete head branches" or a way to delete branches (a cloud session cannot).

Still open from stage 2 ([the 0.17.1 plan](./2026-10-18-upgrade-0.17.1.md)): the proof from 0.16.0 (the owner's call) and deleting `@joeblew999/create@0.16.0` (the owner's: the command is in [the 0.17.1 plan](./2026-10-18-upgrade-0.17.1.md)).

## Notes

- 2026-10-20: a fresh cloud session's start hook set up mise, Node 26.10.0, pnpm 12.14.0 and the repository's `vp` by
  itself, and `vp run ready` passed (18 test files, no lint or type errors).
