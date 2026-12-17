# Remy Auth

Shared authentication for Remy apps, using **Better Auth on Cloudflare Workers**, and the shared UI
package `@joeblew999/remy-ui` its apps are built on.

**Live: https://remy-auth-docs.gedw99.workers.dev**, the one page linking everything:

| What | For | Where | MCP server | llms |
| --- | --- | --- | --- | --- |
| The app | everyone | https://remy-auth.gedw99.workers.dev | | |
| Product guide | people using the app | https://remy-auth-docs.gedw99.workers.dev/docs | https://remy-auth-docs.gedw99.workers.dev/api/mcp/docs | https://remy-auth-docs.gedw99.workers.dev/docs/llms.txt |
| Developer docs | developers | https://remy-auth-docs.gedw99.workers.dev/dev | https://remy-auth-docs.gedw99.workers.dev/api/mcp/dev | https://remy-auth-docs.gedw99.workers.dev/dev/llms.txt |
| API reference | developers calling the API | https://remy-auth-docs.gedw99.workers.dev/reference | https://remy-auth-docs.gedw99.workers.dev/api/mcp/reference | https://remy-auth-docs.gedw99.workers.dev/reference/llms.txt |

All of it for AI tools: https://remy-auth-docs.gedw99.workers.dev/llms.txt; how to add the MCP servers (ChatGPT, Claude, Cursor, VS Code,
Gemini CLI): https://remy-auth-docs.gedw99.workers.dev/dev/ai-tools.

The docs' source is [apps/remy-auth-docs/content](apps/remy-auth-docs/content) (`users/` for the product guide, `dev/` for developers), served by
the docs Worker in [apps/remy-auth-docs/](apps/remy-auth-docs). The repository is a standard Vite Plus monorepo on pnpm
(`vp install`, then `vp run <name>`): every task is written out in its package's `vite.config.ts`, the root
`package.json`'s scripts compose them, and the command line they call is [packages/remy-cli](packages/remy-cli/src)
(`remy`). Every command, generated from them: [COMMANDS.md](COMMANDS.md). Deploying is a push: Cloudflare builds `main`
into production and every other branch into its Preview. Agents start at [apps/remy-auth-docs/content/dev/agents.md](apps/remy-auth-docs/content/dev/agents.md); open work is in
[plans/](plans) (one file per piece of work, [the rule](apps/remy-auth-docs/content/dev/how-we-work.md#plans)); releases in [packages/remy-ui/CHANGELOG.md](packages/remy-ui/CHANGELOG.md).
