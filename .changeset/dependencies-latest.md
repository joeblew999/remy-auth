---
'@joeblew999/remy-ui': minor
'@joeblew999/remy-cli': minor
'@joeblew999/create': minor
---

Every dependency at its latest version: Vite Plus 1.11.0 (Vite 8.4, Vitest 5.1), Fumadocs 17 (core and UI 17,
MDX 16, OpenAPI 13, TypeScript 6), Paraglide 3.5, Wrangler 4.173, Puppeteer 26 with Lighthouse 13.8, TanStack
Router 1.171 and Start 1.170, Better Auth 1.7.30, and the rest. The Cloudflare Vite plugin moves to 1.72.2, its
maintained 1.x line: 2.x drops `wrangler.jsonc` and Wrangler deploys.

Paraglide compiles real message files on every build (`outputStructure: 'message-modules'`, in the platform's options
and the blank app's generate task). The docs Worker's policy allows WebAssembly (`'wasm-unsafe-eval'`), which Fumadocs
17's code highlighter needs; an app's policy is unchanged. One Zod for the whole workspace (an override), as
Fumadocs takes it as a peer.

The docs build takes Fumadocs (fumadocs-core, fumadocs-mdx's runtime) from the platform wherever an app's pages import
it, so an app's docs list nothing new, and an app upgraded with an older fumadocs-mdx in its catalog still builds. Apps
ship their browser scripts' source maps: Lighthouse 13.8 fails a first-party script of 500 KiB or more without one.
