// Written by `vp run docs:cli feature webmcp`. Adapted: one per docs site (its search API and its
// language are props), and page URLs map to Markdown as the site serves it (/docs/es/formats.md).
import { useEffect } from 'react';
import { useRouter } from 'fumadocs-core/framework';

interface ModelContextTool<Input> {
  name: string;
  description: string;
  inputSchema?: object;
  execute: (input: Input) => Promise<unknown>;
}

declare global {
  interface Document {
    /** WebMCP, see https://webmachinelearning.github.io/webmcp/ */
    modelContext?: {
      registerTool: <Input>(tool: ModelContextTool<Input>, options?: { signal?: AbortSignal }) => Promise<void>;
    };
  }
}

/** the Markdown URL of a page, e.g. `/docs/page` -> `/docs/page.md` */
function markdownUrl(url: string) {
  const path = url.split('#')[0]!.replace(/\/$/, '');
  return /^\/(docs|dev)(\/[a-z]{2,3}(-[A-Za-z]{2,4})?)?$/.test(path) ? `${path}/index.md` : `${path}.md`;
}

/** expose the docs to AI agents in the browser */
export function WebMCP({ site, lang: locale }: { site: string; lang: string }) {
  const router = useRouter();

  useEffect(() => {
    const context = document.modelContext;
    if (!context) return;
    const controller = new AbortController();
    const options = { signal: controller.signal };

    void context.registerTool(
      {
        name: 'search_docs',
        description: 'Search the docs, returns matching pages and headings with their URLs',
        inputSchema: {
          type: 'object',
          properties: { query: { type: 'string' } },
          required: ['query'],
        },
        // The site's search API, as Fumadocs' own fetch client called it (removed in fumadocs-core 17).
        async execute({ query }: { query: string }) {
          const url = new URL(`/api/search/${site}`, window.location.origin);
          url.searchParams.set('query', query);
          url.searchParams.set('locale', locale);
          const response = await fetch(url);
          if (!response.ok) throw new Error(await response.text());
          return response.json();
        },
      },
      options,
    );
    void context.registerTool(
      {
        name: 'read_page',
        description: 'Read a docs page as Markdown by its URL',
        inputSchema: {
          type: 'object',
          properties: { url: { type: 'string' } },
          required: ['url'],
        },
        async execute({ url }: { url: string }) {
          const res = await fetch(markdownUrl(url));
          if (!res.ok) throw new Error(`page not found: ${url}`);
          return res.text();
        },
      },
      options,
    );
    void context.registerTool(
      {
        name: 'open_page',
        description: 'Navigate to a docs page by its URL',
        inputSchema: {
          type: 'object',
          properties: { url: { type: 'string' } },
          required: ['url'],
        },
        async execute({ url }: { url: string }) {
          // Awaited, so a navigation that fails reaches the agent as the tool's error, not as "opened".
          await router.push(url);
          return `opened ${url}`;
        },
      },
      options,
    );

    return () => controller.abort();
  }, [router, locale, site]);

  return null;
}
