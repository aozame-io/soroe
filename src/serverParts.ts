/** Small pieces of the dev server (./server.ts): finding a free port, HTML responses. */
import type { HTMLBundle, Server } from 'bun';

import { isRecord } from './guards';

/** A page's socket. Only pages this server made (they know the token) may send to it. */
export type SocketData = { trusted: boolean };
/** Tells `Bun.serve` the type (the value is not used). */
export const SOCKET_DATA: SocketData = { trusted: false };

export function listen(
  serve: (port: number) => Server<SocketData>,
  base: number,
  exact: boolean,
): Server<SocketData> {
  const attempt = (port: number): Server<SocketData> => {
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
