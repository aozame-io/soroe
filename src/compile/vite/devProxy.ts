/**
 * The dev server's proxy (`server.proxy` of a Vite config): requests whose path matches a rule go to
 * another server, WebSockets too. Sent with `node:http` like Vite's own proxy, which does not look
 * at `HTTP_PROXY` either: the targets are mostly on this machine.
 */
import { request as httpRequest, type IncomingMessage } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { Readable } from 'node:stream';

import type { Server, ServerWebSocket } from 'bun';

import type { SocketData } from '../../server/dev/serverParts';
import { hostRefusal, type HostRules } from '../../shared/request/hosts';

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

/** What the other server gets: the client's headers (its `Origin` and cookies too) and the rule's. */
function sentHeaders(req: Request, rule: ProxyRule, url: URL): Record<string, string> {
  const headers = new Headers(req.headers);
  HOP.forEach((name) => {
    headers.delete(name);
  });
  if (rule.changeOrigin) headers.set('host', url.host);
  Object.entries(rule.headers).forEach(([name, value]) => {
    headers.set(name, value);
  });
  return Object.fromEntries(headers);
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
  const { promise, resolve } = Promise.withResolvers<Response>();
  const send = url.protocol === 'https:' ? httpsRequest : httpRequest;
  const out = send(
    url,
    {
      method: req.method,
      headers: sentHeaders(req, rule, url),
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

/** The two ends of a proxied socket. */
export type ProxiedSocket = {
  target: WebSocket;
  /** Set once the client's socket is open. */
  client: Socket | undefined;
  /** What the target sent before that. */
  early: (string | ArrayBuffer)[];
};

/** Opens the target's socket; undefined when the target does not accept it. */
function connect(req: Request, rule: ProxyRule, path: string): Promise<ProxiedSocket | undefined> {
  const url = new URL(targetUrl(rule, path, true));
  // The handshake's own headers are made anew by `WebSocket`; the subprotocols are an option of it
  const headers = Object.entries(sentHeaders(req, rule, url)).filter(
    ([name]) => !name.startsWith('sec-websocket-'),
  );
  // `WebSocket` throws for an empty name (`a,`) and for one that is there twice
  const offered = (req.headers.get('sec-websocket-protocol') ?? '')
    .split(',')
    .map((name) => name.trim())
    .filter((name) => name !== '');
  const options: Bun.WebSocketOptions = {
    headers,
    protocols: [...new Set(offered)],
    tls: { rejectUnauthorized: rule.secure },
  };
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Bun の WebSocket は options を受け取る（DOM の型には無い）
  const target = new WebSocket(url, options as unknown as string[]);
  target.binaryType = 'arraybuffer';
  const joined: ProxiedSocket = { target, client: undefined, early: [] };
  const { promise, resolve } = Promise.withResolvers<ProxiedSocket | undefined>();
  target.addEventListener('open', () => {
    resolve(joined);
  });
  target.addEventListener('message', (event: MessageEvent<string | ArrayBuffer>) => {
    if (joined.client === undefined) joined.early.push(event.data);
    else joined.client.send(event.data);
  });
  target.addEventListener('close', () => {
    resolve(undefined);
    joined.client?.close();
  });
  target.addEventListener('error', () => {
    resolve(undefined);
    joined.client?.close(1011, 'proxy error');
  });
  return promise;
}

/**
 * Joins the client to the target's socket. That one is opened first: the answer to the client names
 * the subprotocol the target chose.
 */
async function join(
  req: Request,
  rule: ProxyRule,
  path: string,
  server: Server<SocketData>,
): Promise<Response> {
  const proxy = await connect(req, rule, path);
  if (proxy === undefined)
    return new Response('proxy error: the WebSocket was not accepted', { status: 502 });
  const { protocol } = proxy.target;
  const upgraded = server.upgrade(req, {
    data: { trusted: false, proxy },
    ...(protocol === '' ? {} : { headers: { 'sec-websocket-protocol': protocol } }),
  });
  if (upgraded) return new Response(null, { status: 101 });
  proxy.target.close();
  return new Response('WebSocket upgrade failed', { status: 400 });
}

export type DevProxy = {
  /** The answer of the other server, or of the upgrade; undefined for a path no rule takes. */
  respond: (req: Request, server: Server<SocketData>) => Promise<Response> | Response | undefined;
  /** For a socket that `respond` upgraded: joins it to the target's. False for other sockets. */
  open: (ws: Socket) => boolean;
  message: (ws: Socket, data: string | Buffer) => boolean;
  close: (ws: Socket) => void;
};

export function devProxy(rules: () => readonly ProxyRule[], hosts: () => HostRules): DevProxy {
  return {
    respond(req, server) {
      const url = new URL(req.url);
      const path = url.pathname + url.search;
      const rule = rules().find((r) => r.matches(path));
      if (rule === undefined) return undefined;
      if (req.headers.get('upgrade')?.toLowerCase() !== 'websocket')
        return forward(req, rule, path);
      if (!rule.ws) return undefined;
      // A browser lets any website open a socket and read it: only the catalog's own page may
      return hostRefusal(req, hosts(), 'always') ?? join(req, rule, path, server);
    },
    open(ws) {
      const { proxy } = ws.data;
      if (proxy === undefined) return false;
      proxy.client = ws;
      proxy.early.forEach((data) => {
        ws.send(data);
      });
      // Closed by the target before the client was there to be told
      if (proxy.target.readyState !== WebSocket.OPEN) ws.close();
      return true;
    },
    message(ws, data) {
      const { proxy } = ws.data;
      if (proxy === undefined) return false;
      proxy.target.send(typeof data === 'string' ? data : new Uint8Array(data));
      return true;
    },
    close(ws) {
      ws.data.proxy?.target.close();
    },
  };
}
