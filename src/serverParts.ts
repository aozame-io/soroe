/** Small pieces of the dev server (./server.ts): finding a free port, HTML responses. */
import type { HTMLBundle, Server } from 'bun';

import { isRecord } from './guards';

export function listen(
  serve: (port: number) => Server<undefined>,
  base: number,
  exact: boolean,
): Server<undefined> {
  const attempt = (port: number): Server<undefined> => {
    try {
      return serve(port);
    } catch (error) {
      const inUse = isRecord(error) && error['code'] === 'EADDRINUSE';
      if (inUse && exact)
        throw new Error(`Port ${String(base)} is not available (--exact-port)`, { cause: error });
      if (!inUse || port - base >= 20) throw error;
      return attempt(port + 1);
    }
  };
  return attempt(base);
}

export function html(body: string): Response {
  return new Response(body, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
  });
}

/** Bun's HTML import: `import page from './x.html'` yields an HTMLBundle with an `index` path. */
function isHtmlBundle(value: unknown): value is HTMLBundle {
  return isRecord(value) && typeof value['index'] === 'string';
}

export function htmlBundle(mod: unknown): HTMLBundle {
  const bundle = isRecord(mod) ? mod['default'] : undefined;
  if (isHtmlBundle(bundle)) return bundle;
  throw new Error('Expected an HTML bundle from the generated iframe.html');
}
