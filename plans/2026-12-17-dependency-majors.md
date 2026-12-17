# Dependency majors: Fumadocs 17, Paraglide 3, the Cloudflare plugin, Puppeteer 26, Mermaid 13

- **Status:** in-progress: every major in and green on GitHub and Cloudflare (719fbd2); left: Mermaid 13 (a day old at 20:52 UTC 2026-12-17; item 17) and item 10
- **Date:** 2026-12-17
- **Owner / Reviewer:** the owner
- **Executor:** Claude (owner, 2026-12-17: "you do it"), from this research

## Goal

Every dependency at its latest version ("upgrade all dependencies", owner, 2026-12-17), the majors included, with
what each major breaks in our code fixed in the same change. The minor and patch versions, and the catalog's
tidying, are the [catalog cleanup plan](./2026-12-17-dependency-catalog-cleanup.md); this plan is what it leaves
out: the majors, which need code changes.

## Context and constraints

- Every version once, in `pnpm-workspace.yaml`'s catalog; **the blank app** (`packages/create/templates/app/pnpm-workspace.yaml`)
  **and the consumer fixture** (`fixtures/consumer/files/pnpm-workspace.yaml`) pin the shared ones too, and
  `tests/unit/dev-flow.unit.spec.ts` refuses the blank app out of step with the workspace.
- Vite Plus moves only through its migrator (`vp dlx --package=vite-plus@<version> vp migrate --no-interactive`,
  [tooling](../apps/remy-auth-docs/content/dev/tooling.md#package-upgrades)). Done to 1.11.0 at the root on
  2026-12-17 (core `8.4.4000`, Vitest 5.1.2; the `vite`/`vitest` peer rules gone); the blank app and the fixture
  still pin 1.3.0 and their old peer rules. Its `minimumReleaseAgeExclude` list goes once 1.11.0 is a day old
  (2026-12-17 06:42 UTC): pnpm's one-day guard stays on.
- pnpm installs nothing younger than a day: lighthouse 13.9.0 (out 2026-12-17) waits.
- Research by three read-only agents, 2026-12-17: the old and new tarballs compared, release notes read, nothing
  installed in the repository. Their working files: `/private/tmp/claude-501/s/487812818072/scratchpad/research-*`
  (this machine, temporary). Not run: `vp run ready` with any of these majors.

## Decisions needed

- [x] **`@cloudflare/vite-plugin`: stay on the 1.x line (1.72.2), not 2.x** (recommended). 2.x reads only
  `cloudflare.config.ts`, throws on a `wrangler.jsonc` without one, writes `.cloudflare/output/v1/` instead of
  `dist/server/wrangler.json`, and "Wrangler cannot deploy apps built with Vite plugin v2. Deploy with `cf deploy`"
  (its [CHANGELOG](https://github.com/cloudflare/workers-sdk/blob/main/packages/vite-plugin-cloudflare/CHANGELOG.md),
  2.0.0). Moving would be the whole project onto Cloudflare's `cf` CLI: its own plan, if ever.
- [x] **Fumadocs 17's WebAssembly highlighter under our CSP:** (decided: `'wasm-unsafe-eval'`, docs Worker only) `'wasm-unsafe-eval'` for the docs Worker only
  (recommended, as [Fumadocs' v17 post](https://fumadocs.dev/blog/v17) says), or install `shiki` and pass its
  JavaScript engine to `createOpenAPIPage` and `createDynamicCodeBlock`.

## Tasks

### `@cloudflare/vite-plugin` 1.58.0 → 1.72.2, wrangler 4.137.0 → 4.173.1

1. [x] Catalog: `'@cloudflare/vite-plugin': '1.72.2'` (npm's `latest-1` tag; its peers `vite ^6.1||^7||^8`,
   `wrangler ^4.171.0`), `wrangler: '4.173.1'`, root, blank app and fixture. Then `pnpm why wrangler`: one copy.
2. [x] Nothing else in our code: every Wrangler command, config key and `unstable_readConfig` we use is in 4.173.1
   ([CHANGELOG](https://github.com/cloudflare/workers-sdk/blob/main/packages/wrangler/CHANGELOG.md)). Behaviour:
   source maps upload when observability is on (both Workers; `"upload_source_maps": false` if size matters);
   Wrangler prints a `cf` banner to stderr in agent sessions (`WRANGLER_HIDE_BANNER=true`; `--json` output is clean).

### Fumadocs: core and ui 16.15.14 → 17.0.1, mdx 15.4.5 → 16.1.4, openapi 12.0.3 → 13.0.0, typescript 5.4.1 → 6.0.0, `@fumadocs/cli` 1.7.0 → 1.10.4

3. [x] `packages/remy-ui/src/docs/components/webmcp.tsx`: `fetchClient` is gone in core 17. Drop its import (line 5)
   and `const client` (line 38); `execute` fetches `/api/search/${site}?query=…&locale=…` itself and returns its JSON.
   Do not regenerate it with `docs:cli`: 1.10.4's template still writes `fetchClient`.
4. [x] `packages/remy-ui/src/docs/lib/source.ts`: `openapiPlugin()` is gone in openapi 13; line 2's import goes and
   line 58 becomes `plugins: [openapi.loaderPlugin()]`.
5. [x] `packages/remy-ui/src/docs/lib/handlers.ts:77`: `llms().index()` returns a `string` again (core 16.17.0);
   `McpLlms`'s `index()` becomes `string | Promise<string>`.
6. [x] `packages/remy-ui/src/docs/remark-ui-words.ts:51`: since core 16.17.0 the Markdown output (the `.md` pages,
   llms.txt, MCP's `get_page`, Ask AI's pages, search) is cut from the authored source, so our `:ui[key]` words would
   show raw (32 markers in 8 pages; no check covers it). Call `replaceSource(file, node, word)` from
   `fumadocs-core/mdx-plugins/stringifier` before inserting the word, as Fumadocs' own `remark-mdx-files` does; and
   add a check that a page's `.md` holds the word, not the marker.
7. [x] The CSP decision above: `'wasm-unsafe-eval'` through an optional `wasm` flag on `cspNonce` and
   `startMiddleware`'s `csp` (`packages/remy-ui/src/start.ts`), passed by `docs/start.ts` only; the app's policy stays
   exact (`checks.ts` asserts it). Without it, `/reference` (openapi 13 highlights in the browser) and Ask AI's code
   answers fail under the policy.
8. [x] `apps/remy-auth-docs/content/ui/en.json`: Fumadocs UI's text keys changed: 20 to add (among them
   `Skip to Content(skip link)`, `Language(language switcher)`, `Theme(site menu)`, the three `(404 not found page)`
   strings, 11 `(image zoom)` ones), 5 to remove (the three `(404 page)` keys,
   `Choose a language(language switcher)(aria-label)`, `Toggle Menu(mobile menu)(aria-label)`); then
   `vp run translate`.
9. [x] `content/users/faq.mdx:6` (and `faq.es.mdx`): `<Accordions type="single">` loses `type` (Base UI opens one
   at a time already).
10. [ ] (left: deprecated, still works) `packages/remy-ui/src/docs/docs/view.tsx:61`: `collections[page.site].client().getPage(page.path)` instead of the
    deprecated `.body` (mdx 16.1.0).
11. [x] Catalog: the six, plus `@base-ui/react` 1.9.0 and `zod` 4.6.7 (ui 17, openapi 13 and mdx 16 require them);
    `fumadocs-mdx` in the blank app and the fixture too; `packages/remy-ui/src/docs/cli.json`'s `$schema` to 1.10.4.

### Paraglide 2.25.4 → 3.5.1

Compiled both against our real catalog: all 300 messages in all 13 locales render the same, and URL localisation,
redirects and the `/api` strategy answer the same
([CHANGELOG](https://github.com/generaltranslation/paraglide-js/blob/main/CHANGELOG.md),
[v3 post](https://github.com/generaltranslation/paraglide-js/blob/main/blog/v3/index.md); the repository moved to
`generaltranslation/paraglide-js`).

12. [x] **The break:** 3.x's Vite plugin writes `virtual:` imports into the on-disk messages on `vite build`, which
    plain Node (the Playwright specs importing `@joeblew999/remy-ui/messages`, the docs Worker's `sections.ts`, the
    published package) cannot load. Set `outputStructure: 'message-modules'` in `packages/remy-ui/paraglide.mjs` and
    `packages/remy-ui/src/app-catalog.ts` (type and value), and `--output-structure message-modules` in the blank
    app's `vite.config.ts`, as [Paraglide's TanStack Start guide](https://paraglidejs.com/tanstack-start) does.
13. [x] Catalog `'3.5.1'`: root, blank app, fixture; `@inlang/sdk` moves to 4.x with it. A changeset (remy-ui's
    output changes).
14. [x] `packages/remy-ui/src/matching.ts:60-78`: `answeredEarlier()` worked around 2.x running custom strategies
    first; 3.3.0 runs them in order. Remove it (and `strategy`, `extractLocaleFromRequestWithStrategies` from the
    imports); results are identical without it.
15. [ ] Noted, no edit: every response now carries `Vary: Cookie, Accept-Language` (`custom-chinese` is configured);
    Paraglide parses Accept-Language per RFC 9110 (`q=0` skipped), while our `acceptLanguageTags` in `matching.ts`
    still splits on `';q='`: apply the same rules there.

### puppeteer-core 25.12.0 → 26.2.0, with lighthouse 13.5.0 → 13.8.0

16. [x] Together, or lighthouse keeps its own 25.x copy and `checks.ts:7`'s `Browser` type is another copy's:
    lighthouse 13.8.0 needs `^26.1.0`. 26.0.0's breaks (tab targets, `installExtension`, Shift, covered clicks) touch
    nothing we call ([release](https://github.com/puppeteer/puppeteer/releases/tag/puppeteer-core-v26.0.0)). 13.8
    adds `frame-title-unique` (we have no iframes): `vp run test:audits` confirms the gate.

### Mermaid 12.0.0 → 13.0.0

17. [ ] Not researched yet: read its migration notes against our use in remy-ui's docs before moving it.

## Verification

- `vp run ready`, then `vp run ci` (the browser checks, the docs', the audits) and the new-app test.
- A branch push first: both Previews build (the docs' since 6364d2d), `pnpm remy docs test remote <docs Preview>`.
- By hand on the docs Preview: `/reference`'s code examples highlighted, an Ask AI answer with code, a page's `.md`
  showing a `:ui[...]` word as words.

## Limitations and follow-ups

- `@cloudflare/vite-plugin` 2.x and the `cf` CLI: a plan of their own if wanted.
- lighthouse 13.9.0 once a day old.

## Done (2026-12-17)

Every dependency at its latest, by `pnpm update -r --latest` and the edits above; also needed: one Zod for the
workspace (an override: two Zods made two fumadocs-core copies whose types did not meet), Lighthouse 13.8's real
result types in `checks.ts`, and `**/project.inlang/cache/` ignored (Paraglide 3's compiler cache). `vp run ready`
green; the push's `vp run ci` runs the browser, docs and audit checks.
