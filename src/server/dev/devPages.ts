/** The dev server's two pages: the manager (`/`) and the preview (`/iframe.html`). */
import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';

import type { Server, TLSOptions } from 'bun';

import { serverHeaders } from '../../compile/vite/serverOptions';
import { buildManager, type ManagerBundle } from '../build/builder';
import { managerHtml } from '../build/managerHtml';
import type { ResolvedConfig } from '../config/resolvedConfig';
import { html, type SocketData } from './serverParts';

/** Pages allowed to embed the dev server, as in Storybook 11: its own and ones on this machine. */
const FRAME_ANCESTORS = [
  "'self'",
  'http://localhost:*',
  'http://*.localhost:*',
  'http://127.0.0.1:*',
].join(' ');

/**
 * Headers of the dev server's pages and static files: Storybook's `core.crossOriginIsolated` (the
 * two headers that give a page `SharedArrayBuffer`), then `server.headers` of a Vite config.
 */
export const devHeaders = (config: ResolvedConfig): Record<string, string> => ({
  ...(config.crossOriginIsolated
    ? {
        'cross-origin-opener-policy': 'same-origin',
        'cross-origin-embedder-policy': 'require-corp',
      }
    : {}),
  ...serverHeaders(config.vite),
});

/**
 * Keeps a website from showing the local catalog in a frame and driving it (Storybook's
 * `security.insecureRemoteIframeEmbed: true` allows it). Static builds are not restricted.
 */
function restrictFraming(res: Response, config: ResolvedConfig): Response {
  Object.entries(devHeaders(config)).forEach(([name, value]) => {
    res.headers.set(name, value);
  });
  if (!config.insecureRemoteIframeEmbed)
    res.headers.set('content-security-policy', `frame-ancestors ${FRAME_ANCESTORS}`);
  return res;
}

export type DevManager = {
  /** Builds the manager again (addons or the manager file changed). */
  rebuild: (config: ResolvedConfig) => Promise<void>;
  /** Writes the page again: the config is part of it. */
  refresh: (config: ResolvedConfig) => void;
  respond: () => Response;
  asset: (path: string) => Blob | undefined;
};

/**
 * The manager page; with `--preview-only` nothing is built and `/` answers 404, as in Storybook.
 * `wsToken` lets the page send over the dev socket.
 */
export async function devManager(first: ResolvedConfig, wsToken: string): Promise<DevManager> {
  let config = first;
  let bundle: ManagerBundle | undefined;
  let page = '';
  const manager: DevManager = {
    async rebuild(next) {
      if (!next.previewOnly) bundle = await buildManager(next);
      manager.refresh(next);
    },
    refresh(next) {
      config = next;
      if (bundle !== undefined) page = managerHtml(next, true, bundle, { wsToken });
    },
    respond: () =>
      bundle === undefined
        ? new Response('No manager UI (--preview-only). Open /iframe.html?navigator=true', {
            status: 404,
          })
        : restrictFraming(html(page), config),
    asset: (path) => bundle?.files.get(path),
  };
  await manager.rebuild(first);
  return manager;
}

/** Where the server reaches itself: a wildcard address is not one to connect to. */
const LOOPBACK: Readonly<Record<string, string>> = { '0.0.0.0': '127.0.0.1', '::': '::1' };

const PEM_END = '-----END CERTIFICATE-----';

/**
 * The certificates the server shows, as text: what it must meet when it calls itself. A file can
 * hold the authorities behind the certificate too (`fullchain.pem`). Those are left out: trusted,
 * they would let in every certificate they signed.
 */
const ownCertificates = async (cert: TLSOptions['cert']): Promise<string> => {
  const texts = await Promise.all(
    [cert ?? []]
      .flat()
      .map((c) =>
        new Response(
          typeof c === 'string' || c instanceof Blob ? c : new TextDecoder().decode(c),
        ).text(),
      ),
  );
  return texts.map((text) => `${text.split(PEM_END, 1).join('')}${PEM_END}\n`).join('');
};

/** Node's words for an old certificate do not say whose it is. */
const ownError = (error: Error): Error =>
  Reflect.get(error, 'code') === 'CERT_HAS_EXPIRED'
    ? new Error('The certificate of --ssl-cert has expired. Make a new one and restart.', {
        cause: error,
      })
    : error;

/**
 * `node:http` rather than `fetch`: `fetch` would send this through the user's `HTTP_PROXY`, which
 * can't reach this machine.
 */
function getOwn(server: Server<SocketData>, path: string, ca: string): Promise<Response> {
  const hostname = server.hostname ?? 'localhost';
  const { promise, resolve, reject } = Promise.withResolvers<Response>();
  const request = server.protocol === 'https' ? httpsRequest : httpRequest;
  request(
    {
      hostname: LOOPBACK[hostname] ?? hostname,
      port: server.port,
      path,
      // This very process: only its own certificate will do. That one may be self-signed, come from
      // an authority this machine does not know, or name another host
      ca,
      allowPartialTrustChain: true,
      checkServerIdentity: () => undefined,
    },
    (res) => {
      const chunks: Uint8Array[] = [];
      res.on('data', (chunk: Uint8Array) => {
        chunks.push(chunk);
      });
      res.on('error', reject);
      res.on('end', () => {
        resolve(
          new Response(Buffer.concat(chunks), {
            status: res.statusCode ?? 500,
            headers: { 'content-type': res.headers['content-type'] ?? 'text/html;charset=utf-8' },
          }),
        );
      });
    },
  )
    .on('error', (error) => {
      reject(ownError(error));
    })
    .end();
  return promise;
}

/**
 * `/iframe.html`. Bun's HTML routes take no headers, so the bundled page is a route of its own and
 * this one passes it on with ours. HMR works the same: Bun finds the page by its script. The
 * inner path is random, because a page that knew it could frame the preview without the header.
 */
export async function previewPage(
  getConfig: () => ResolvedConfig,
  tls?: TLSOptions,
): Promise<{
  bundlePath: string;
  respond: (req: Request, server: Server<SocketData>) => Promise<Response>;
}> {
  const ca = await ownCertificates(tls?.cert);
  const bundlePath = `/__soroe/${crypto.randomUUID()}/iframe.html`;
  return {
    bundlePath,
    respond: async (_req, server) =>
      restrictFraming(await getOwn(server, bundlePath, ca), getConfig()),
  };
}
