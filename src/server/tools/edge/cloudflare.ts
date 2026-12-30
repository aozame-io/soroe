/**
 * The MCP server of a published catalog as a Cloudflare Worker (or a Pages function in advanced
 * mode): answers `…/mcp` from the catalog's own static files, which it reads through the `ASSETS`
 * binding. `soroe build --mcp cloudflare` bundles it into the output as `_worker.js` (./build.ts).
 * Runs in the Workers runtime: no Bun, no Node.
 */
import { publishedMcp } from '../published';

type Env = { ASSETS?: { fetch: (input: Request | string) => Promise<Response> } };

const ENDPOINT = /\/mcp\/?$/u;
/** The catalog is public and the tools only read it, so a page of any website may ask. */
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, DELETE, OPTIONS',
  'access-control-allow-headers': 'content-type, accept, mcp-protocol-version, mcp-session-id',
  'access-control-max-age': '86400',
};

function withCors(res: Response): Response {
  const headers = new Headers(res.headers);
  Object.entries(CORS).forEach(([key, value]) => {
    headers.set(key, value);
  });
  return new Response(res.body, { status: res.status, headers });
}

export function cloudflareWorker(version: string): {
  fetch: (req: Request, env: Env) => Promise<Response>;
} {
  return {
    async fetch(req, env) {
      const assets = env.ASSETS;
      const url = new URL(req.url);
      if (assets === undefined)
        return new Response(
          'The ASSETS binding is missing: bind the catalog folder as static assets named ASSETS.',
          { status: 500 },
        );
      // a host that sends every request here: the other paths are the catalog's files
      if (!ENDPOINT.test(url.pathname)) return assets.fetch(req);
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
      const base = new URL(url.pathname.replace(ENDPOINT, '/'), url.origin).href;
      const { handler, sources } = publishedMcp({
        version,
        url: base,
        read: async (path) => {
          const res = await assets.fetch(new URL(path, base).href);
          return res.ok ? res.text() : undefined;
        },
      });
      return withCors(await handler.respond(req, sources));
    },
  };
}
