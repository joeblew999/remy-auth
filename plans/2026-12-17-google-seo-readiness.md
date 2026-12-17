# Google SEO & AI Mode Readiness

- **Status:** proposed
- **Date:** 2026-12-17
- **Owner / Reviewer:** Owner
- **Executor:** Agent / Owner (Search Console steps require account access)

## Goal

Ensure Google Search, AI Mode, and AI Overviews properly discover, index, and attribute both `remy-auth` and `remy-auth-docs` using the SSR/prerendered HTML, canonical tags, `hreflang` alternates, and sitemaps already built into `@joeblew999/remy-ui`.

## Context & Constraints

- **Already implemented in repo:**
  - TanStack Start SSR / prerendering serves complete HTML to both users and Googlebot.
  - `packages/remy-ui/src/seo.ts` generates self-canonical URLs, reciprocal `hreflang` links, `x-default`, `/sitemap.xml`, and `/robots.txt`.
  - `apps/remy-auth-docs/content/dev/ai-tools.md` documents how Google Search/AI Mode reads the HTML pages (not `llms.txt` or MCP servers).
- **Private/app routes** remain `noindex` and excluded from sitemaps.
- **No cloaking:** Googlebot and users receive the same rendered HTML.

## Tasks

1. [ ] Verify ownership of `remy-auth.gedw99.workers.dev` and `remy-auth-docs.gedw99.workers.dev` (or custom production domains) in **Google Search Console**.
2. [ ] Submit `/sitemap.xml` for both the app site and the docs Worker.
3. [ ] Confirm the docs site is included in Search Console's **Search generative AI features** setting (per `apps/remy-auth-docs/content/dev/ai-tools.md`).
4. [ ] Spot-check live pages with URL Inspection in Search Console to verify:
   - Full HTML text and titles are indexed without relying on client-side JS.
   - Canonical tags and `hreflang` alternates (English/Spanish/`x-default`) are recognized with no conflicts.
   - Doc page titles include their audience suffix (`| Remy product guide`, `| Remy developer docs`, `| Remy API reference`).
5. [ ] Run Lighthouse checks (`vp run test:audits`) and address any SEO or Core Web Vitals regressions.

## Verification

- Search Console shows both sitemaps processed with `Success` and zero critical indexing errors.
- `vp run test:audits` passes.
- `vp run test:docs` passes.

## Limitations & Follow-ups

- Search Console verification and sitemap submission require owner account access.
- If moving from `*.workers.dev` to custom domains, update canonical origins and re-submit sitemaps.
