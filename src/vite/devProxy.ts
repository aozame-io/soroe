/**
 * The dev server's proxy (`server.proxy` of a Vite config): requests whose path matches a rule go to
 * another server, WebSockets too. Sent with `node:http` like Vite's own proxy, which does not look
 * at `HTTP_PROXY` either: the targets are mostly on this machine.
 */
import { request as httpRequest, type IncomingMessage } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { Readable } from 'node:stream';

import type { Server, ServerWebSocket } from 'bun';

import type { SocketData } from '../dev/serverParts';

export type ProxyRule = {
  /** True for a path (with its query) that this rule takes. */
  matches: (path: string) => boolean;
  target: string;
  /** The `Host` header names the target instead of the dev server. */
  changeOrigin: boolean;
  rewrite: (path: string) => string;
  /** Added to the request. */
  headers: Record<string, string>;
  /** False accepts a certificate that cannot be verified. */
  secure: boolean;
  ws: boolean;
};

/** Headers that belong to one connection, not to the message. */
const HOP = new Set([
  'connection',
  'keep-alive',
  'transfer-encoding',
  'upgrade',
  'proxy-connection',
]);
const NO_BODY = new Set([101, 204, 205, 304]);

/** Where `path` goes: the target's own path comes first, as in http-proxy. */
export function targetUrl(rule: ProxyRule, path: string, socket = false): string {
  const target = new URL(rule.target);
  target.protocol = socket
    ? target.protocol.replace(/^http/u, 'ws')
    : target.protocol.replace(/^ws/u, 'http');
  const base = target.pathname.replace(/\/$/u, '');
  return `${target.origin}${base}${rule.rewrite(path)}`;
}

function toResponse(res: IncomingMessage): Response {
  const headers = new Headers();
  Object.entries(res.headers).forEach(([name, value]) => {
    if (HOP.has(name) || value === undefined) return;
    [value].flat().forEach((one) => {
      headers.append(name, one);
    });
  });
  const status = res.statusCode ?? 502;
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Node の ReadableStream は Web のものと同じ形
  const body = NO_BODY.has(status) ? null : (Readable.toWeb(res) as unknown as ReadableStream);
  if (body === null) res.resume();
  return new Response(body, { status, statusText: res.statusMessage ?? '', headers });
}

function forward(req: Request, rule: ProxyRule, path: string): Promise<Response> {
  const url = new URL(targetUrl(rule, path));
  const headers: Record<string, string> = {};
  [...req.headers].forEach(([name, value]) => {
    if (!HOP.has(name)) headers[name] = value;
  });
  if (rule.changeOrigin) headers['host'] = url.host;
  const { promise, resolve } = Promise.withResolvers<Response>();
  const send = url.protocol === 'https:' ? httpsRequest : httpRequest;
  const out = send(
    url,
    {
      method: req.method,
      headers: { ...headers, ...rule.headers },
      rejectUnauthorized: rule.secure,
    },
    (res) => {
      resolve(toResponse(res));
    },
  );
  out.on('error', (error) => {
    resolve(new Response(`proxy error: ${error.message}`, { status: 502 }));
  });
  if (req.body === null) out.end();
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Web の ReadableStream は Node のものと同じ形
  else Readable.fromWeb(req.body as unknown as Parameters<typeof Readable.fromWeb>[0]).pipe(out);
  return promise;
}

type Socket = ServerWebSocket<SocketData>;

export type DevProxy = {
  /** The answer of the other server, or of the upgrade; undefined for a path no rule takes. */
  respond: (req: Request, server: Server<SocketData>) => Promise<Response> | Response | undefined;
  /** For a socket that `respond` upgraded: joins it to the target's. False for other sockets. */
  open: (ws: Socket) => boolean;
  message: (ws: Socket, data: string | Buffer) => boolean;
  close: (ws: Socket) => void;
};

export function devProxy(rules: () => readonly ProxyRule[]): DevProxy {
  const targets = new WeakMap<Socket, WebSocket>();
  const waiting = new WeakMap<Socket, (string | Uint8Array<ArrayBuffer>)[]>();
  return {
    respond(req, server) {
      const url = new URL(req.url);
      const path = url.pathname + url.search;
      const rule = rules().find((r) => r.matches(path));
      if (rule === undefined) return undefined;
      if (req.headers.get('upgrade')?.toLowerCase() !== 'websocket')
        return forward(req, rule, path);
      if (!rule.ws) return undefined;
      const data = { trusted: false, proxy: targetUrl(rule, path, true) };
      return server.upgrade(req, { data })
        ? new Response(null, { status: 101 })
        : new Response('WebSocket upgrade failed', { status: 400 });
    },
    open(ws) {
      const { proxy } = ws.data;
      if (proxy === undefined) return false;
      const target = new WebSocket(proxy);
      target.binaryType = 'arraybuffer';
      targets.set(ws, target);
      waiting.set(ws, []);
      target.addEventListener('open', () => {
        (waiting.get(ws) ?? []).forEach((data) => {
          target.send(data);
        });
        waiting.delete(ws);
      });
      target.addEventListener('message', (event: MessageEvent<string | ArrayBuffer>) => {
        ws.send(event.data);
      });
      target.addEventListener('close', () => {
        ws.close();
      });
      target.addEventListener('error', () => {
        ws.close(1011, 'proxy error');
      });
      return true;
    },
    message(ws, data) {
      const target = targets.get(ws);
      if (target === undefined) return false;
      const queue = waiting.get(ws);
      const sent = typeof data === 'string' ? data : new Uint8Array(data);
      if (queue === undefined) target.send(sent);
      else queue.push(sent);
      return true;
    },
    close(ws) {
      targets.get(ws)?.close();
      targets.delete(ws);
    },
  };
}
