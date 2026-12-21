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
      return (await file.exists())
        ? new Response(file)
        : new Response('Not found', { status: 404 });
    },
  });
}

export function serverUrl(server: ReturnType<typeof Bun.serve>): string {
  return `http://${server.hostname ?? 'localhost'}:${String(server.port)}/`;
}
