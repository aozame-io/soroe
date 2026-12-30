import { resolve, sep } from 'node:path';

import type { TLSOptions } from 'bun';

import { hostRefusal, LOCAL_ONLY, readableBy, type HostRules } from '../../shared/request/hosts';
import { notFound } from './notFoundPage';

/**
 * Serve a built catalog directory. Paths outside `root` are refused, and so are names the server
 * does not go by: the catalog may not be public, and a website could point its own name here.
 */
export function serveDir(
  root: string,
  options: {
    port: number;
    hostname: string;
    tls?: TLSOptions | undefined;
    /** The names it answers to, and whose pages may read its JSON; by default this machine's. */
    hosts?: HostRules | undefined;
    /** Answers `/mcp` (the MCP server of the build, src/server/tools/published.ts). */
    mcp?: ((req: Request) => Promise<Response>) | undefined;
  },
): ReturnType<typeof Bun.serve> {
  const { tls, mcp, hosts = LOCAL_ONLY, ...rest } = options;
  return Bun.serve({
    ...rest,
    ...(tls === undefined ? {} : { tls }),
    async fetch(req) {
      // it only reads; `/mcp` has a rule of its own for who may send
      const refused = hostRefusal(req, hosts, 'never');
      if (refused !== undefined) return refused;
      let path: string;
      try {
        path = decodeURIComponent(new URL(req.url).pathname);
      } catch {
        return new Response('Bad request', { status: 400 });
      }
      if (mcp !== undefined && path === '/mcp') return mcp(req);
      const full = resolve(root, `.${path.endsWith('/') ? `${path}index.html` : path}`);
      if (full !== root && !full.startsWith(root + sep))
        return new Response('Forbidden', { status: 403 });
      const file = Bun.file(full);
      if (!(await file.exists())) return notFound(req, path);
      const headers: Record<string, string> = { 'cache-control': cacheControl(path) };
      // The index may be read by another catalog that composes this one (`refs`)
      if (path.endsWith('.json')) Object.assign(headers, readableBy(req, hosts));
      return new Response(file, { headers });
    },
  });
}

/**
 * `assets/` holds only content-hashed files, so they never change under the same URL; everything
 * else (`index.html`, `iframe.html`, `index.json`, `staticDirs` files) is revalidated every time.
 */
function cacheControl(path: string): string {
  return path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache';
}

export function serverUrl(server: ReturnType<typeof Bun.serve>): string {
  const proto = server.protocol ?? 'http';
  return `${proto}://${server.hostname ?? 'localhost'}:${String(server.port)}/`;
}
