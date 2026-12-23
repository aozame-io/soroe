/** Small pieces of the dev server (./server.ts): finding a free port, HTML responses. */
import { join } from 'node:path';

import type { HTMLBundle, Server, ServerWebSocket, WebSocketHandler } from 'bun';

import type { ResolvedConfig } from '../config/config';
import { isRecord } from '../guards';
import { log } from '../log';
import type { ReviewMessage } from '../review/routes';
import type { TestWidgetMessage } from '../testWidget/state';
import type { DevProxy } from '../vite/devProxy';
import type { ChangesMessage } from './changeDetection';

/** A page's socket. Only pages this server made (they know the token) may send to it. */
export type SocketData = {
  trusted: boolean;
  /** The address a proxied socket is joined to (devProxy.ts). */
  proxy?: string | undefined;
};
/** Tells `Bun.serve` the type (the value is not used). */
const SOCKET_DATA: SocketData = { trusted: false };

/** What the server tells the open pages. */
type ReloadMessage =
  | { type: 'index'; indexChanged: boolean; files: string[] }
  | { type: 'error'; errors: string[] }
  | { type: 'reload' }
  | ReviewMessage
  | ChangesMessage
  | TestWidgetMessage;

/** The sockets of the open pages, and a way to tell them all something. */
export function openSockets() {
  const sockets = new Set<ServerWebSocket<SocketData>>();
  return {
    sockets,
    broadcast: (msg: ReloadMessage): void => {
      const data = JSON.stringify(msg);
      for (const ws of sockets) ws.send(data);
    },
  };
}

export function upgrade(
  server: Server<SocketData>,
  req: Request,
  data: SocketData,
): Response | undefined {
  return server.upgrade(req, { data })
    ? undefined
    : new Response('Upgrade failed', { status: 400 });
}

/** Folders whose changes are nobody's edits. */
export const unwatched = (config: ResolvedConfig): string[] => [
  join(config.root, 'node_modules'),
  join(config.root, '.git'),
  config.outDir,
  config.cacheDir,
];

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

export function logIndexUpdate(files: string[], ms: number): void {
  const label = files.length === 1 ? (files[0] ?? '') : `${String(files.length)} files`;
  log.info(`${log.dim(label)} index updated in ${log.bold(`${String(Math.round(ms))}ms`)}`);
}

/**
 * JSON that another catalog may read to compose this one (`refs`). `readable` says which pages
 * (src/request/hosts.ts `readableBy`).
 */
export function openJson(body: string, readable: Record<string, string>): Response {
  return new Response(body, {
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...readable },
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

type Socket = ServerWebSocket<SocketData>;

/** The dev socket's handlers; sockets that the proxy joined to another server go to the proxy. */
export function socketHandlers(
  sockets: Set<Socket>,
  proxy: DevProxy,
  link: { message: (ws: Socket, data: string) => void },
  opened: (ws: Socket) => void,
): WebSocketHandler<SocketData> {
  return {
    data: SOCKET_DATA,
    open(ws) {
      if (proxy.open(ws)) return;
      sockets.add(ws);
      opened(ws);
    },
    close(ws) {
      proxy.close(ws);
      sockets.delete(ws);
    },
    message(ws, data) {
      if (!proxy.message(ws, data) && ws.data.trusted) link.message(ws, String(data));
    },
  };
}
