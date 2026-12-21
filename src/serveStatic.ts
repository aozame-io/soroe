import { resolve, sep } from 'node:path';

/** Serve a built catalog directory. Paths outside `root` are refused. */
export function serveDir(
  root: string,
  options: { port: number; hostname: string },
): ReturnType<typeof Bun.serve> {
  return Bun.serve({
    ...options,
    async fetch(req) {
      const path = decodeURIComponent(new URL(req.url).pathname);
      const full = resolve(root, `.${path.endsWith('/') ? `${path}index.html` : path}`);
      if (full !== root && !full.startsWith(root + sep))
        return new Response('Forbidden', { status: 403 });
      const file = Bun.file(full);
      if (!(await file.exists())) return new Response('Not found', { status: 404 });
      return new Response(file, { headers: { 'cache-control': cacheControl(path) } });
    },
  });
}

/**
 * `assets/` holds only content-hashed files, so they never change under the same URL; everything
 * else (`index.html`, `iframe.html`, `index.json`, `staticDir` files) is revalidated every time.
 */
function cacheControl(path: string): string {
  return path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache';
}

export function serverUrl(server: ReturnType<typeof Bun.serve>): string {
  return `http://${server.hostname ?? 'localhost'}:${String(server.port)}/`;
}
