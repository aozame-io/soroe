import { resolve, sep } from 'node:path';

import type { TLSOptions } from 'bun';

import { notFound } from './notFoundPage';

/** Serve a built catalog directory. Paths outside `root` are refused. */
export function serveDir(
  root: string,
  options: {
    port: number;
    hostname: string;
    tls?: TLSOptions | undefined;
    /** Answers `/mcp` (the MCP server of the build, src/tools/published.ts). */
    mcp?: ((req: Request) => Promise<Response>) | undefined;
  },
): ReturnType<typeof Bun.serve> {
  const { tls, mcp, ...rest } = options;
  return Bun.serve({
    ...rest,
    ...(tls === undefined ? {} : { tls }),
    async fetch(req) {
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
      if (path.endsWith('.json')) headers['access-control-allow-origin'] = '*';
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
