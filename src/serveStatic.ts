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
      // The index may be read by another catalog that composes this one (`refs`)
      return path.endsWith('.json')
        ? new Response(file, { headers: { 'access-control-allow-origin': '*' } })
        : new Response(file);
    },
  });
}

export function serverUrl(server: ReturnType<typeof Bun.serve>): string {
  return `http://${server.hostname ?? 'localhost'}:${String(server.port)}/`;
}
