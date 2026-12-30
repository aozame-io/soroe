import { join, resolve } from 'node:path';

import type { Server, TLSOptions } from 'bun';

import { buildIndex } from '../../compile/indexer/indexer';
import { MOCKS_ENV } from '../../compile/mocking/modules';
import { withVite } from '../../compile/vite';
import { devProxy } from '../../compile/vite/devProxy';
import { proxyRules } from '../../compile/vite/serverOptions';
import { log } from '../../shared/log';
import { publishedIndex } from '../../shared/options/catalogFormat';
import { readableBy, type HostRules } from '../../shared/request/hosts';
import { writeDevIframeHtml } from '../build/builder';
import { notFound } from '../build/notFoundPage';
import { VERSION } from '../build/version';
import { loadConfig, type ConfigOverrides } from '../config/config';
import { tellNotes } from '../config/configFile';
import { staticFile } from '../config/staticDirs';
import { openJson } from '../request/openJson';
import { reviewRoutes } from '../review/routes';
import { serverLink } from '../status/serverChannel';
import { testWidget } from '../testWidget/controller';
import { manifestRoutes } from '../tools/serveManifest';
import { changeDetection } from './changeDetection';
import { previewOnlyUrl } from './cliUrls';
import { devHeaders, devManager, previewPage } from './devPages';
import { rebuilder, type DevState } from './rebuild';
import { actionRoutes, fallbackRefusal, guardRoutes, SOCKET_PATH, warnIfOpen } from './routes';
import {
  htmlBundle,
  listen,
  openSockets,
  socketHandlers,
  type SocketData,
  unwatched,
  upgrade,
} from './serverParts';
import { isIgnored } from './watchIgnore';
import { watchProject } from './watchProject';

export type DevServerOptions = ConfigOverrides & {
  cwd?: string | undefined;
  host?: string | undefined;
  /** `--exact-port`: fail when the port is taken instead of trying the next ones. */
  exactPort?: boolean | undefined;
  /** `--https` with `--ssl-cert` / `--ssl-key` (/ `--ssl-ca`). */
  tls?: TLSOptions | undefined;
};

export type DevServer = {
  url: string;
  server: Server<SocketData>;
  close: () => Promise<void>;
  /** Problems of the first index (`--smoke-test` fails on them). */
  errors: string[];
  /** Resolves after the next index rebuild finishes (handy in tests). */
  rebuild: () => Promise<void>;
};

/**
 * Dev server built on Bun's full-stack dev server:
 * - the preview iframe is an HTML route, so Bun bundles it on demand, watches the
 *   module graph, shows its error overlay and pushes HMR updates (no full rebuilds);
 * - this process only keeps the story index fresh and tells the manager about it.
 */
export async function startDevServer(opts: DevServerOptions = {}): Promise<DevServer> {
  const { cwd, host, exactPort, tls, ...overrides } = opts;
  const readConfig = async () => withVite(await loadConfig(cwd, overrides), 'development');
  const config = await readConfig();
  tellNotes(config);
  const t0 = performance.now();
  if (config.mocks.length > 0 && process.env[MOCKS_ENV] === undefined) {
    log.warn('module mocks are ignored by this dev server: start it with `soroe dev`');
  }
  // Bun's dev server takes its bundler plugins from the bunfig.toml of the directory the process started in
  if (config.plugins.length > 0 && resolve(process.cwd()) !== config.root) {
    log.warn(
      `bunfig.toml plugins of ${config.root} are only used when soroe starts there (run it from that directory)`,
    );
  }

  const token = crypto.randomUUID();
  // The manager does not need the index, and Bun bundles it beside the main thread
  const [first, manager] = await Promise.all([buildIndex(config), devManager(config, token)]);
  tellNotes({ notes: first.notes });
  // What is served now. A rebuild (./rebuild.ts) replaces its parts; the routes read it anew each time.
  const state: DevState = {
    config,
    index: first.index,
    indexJson: publishedIndex(first.index, VERSION),
    files: first.files,
    indexErrors: first.errors,
    indexNotes: first.notes,
    rules: proxyRules(config.vite),
    pending: undefined,
  };
  const iframePath = await writeDevIframeHtml(config, state.files);
  const iframe = htmlBundle(await import(iframePath));
  const preview = await previewPage(() => state.config, tls);

  const { sockets, broadcast } = openSockets();
  const current = async () => {
    await state.pending?.promise;
    return { config: state.config, index: state.index };
  };
  // the test widget of the sidebar
  const tests = testWidget({ load: current, overrides, broadcast });
  await tests.restore();
  const { runForAgent: runTests } = tests;
  const manifests = manifestRoutes(() => ({
    config: state.config,
    index: state.index,
    errors: state.indexErrors,
    ready: state.pending?.promise,
    host,
    runTests,
  }));
  // the channel and the statuses shared with the open pages (addons' `experimental_serverChannel`)
  const link = serverLink(sockets, tests.receive);
  await Promise.all(config.addons.flatMap((addon) => addon.serverChannel?.(link.channel) ?? []));
  // Which requests are answered at all (src/shared/request/hosts.ts). Read anew: the config can change.
  const hosts = (): HostRules => ({ host, allowed: state.config.allowedHosts });
  // the curated review of `soroe tools review create`, shown on the manager's review page
  const indexNow = async () => {
    const now = await current();
    return now.index;
  };
  const review = reviewRoutes(indexNow, broadcast, hosts);
  // git change detection: new / modified / related stories in the sidebar
  const changes = changeDetection(current, broadcast);

  const proxy = devProxy(() => state.rules, hosts);
  const hostname = host ?? 'localhost';
  const serve = (port: number) =>
    Bun.serve({
      port,
      hostname,
      // The first page waits until everything is bundled: 15 s in a catalog with 1,400 stories.
      // Bun closes a connection without an answer after 10
      idleTimeout: 0,
      ...(tls === undefined ? {} : { tls }),
      development: { hmr: true, console: true },
      routes: guardRoutes(hosts, {
        [preview.bundlePath]: iframe,
        '/iframe.html': preview.respond,
        '/': manager.respond,
        '/index.html': manager.respond,
        ...actionRoutes({ config: () => state.config, hosts }),
        // Readable by pages of this machine so that another catalog can compose this one (`refs`).
        '/index.json': async (req) => {
          await state.pending?.promise;
          return openJson(state.indexJson, readableBy(req, hosts()));
        },
      }),
      async fetch(req, srv) {
        const url = new URL(req.url);
        const refused = fallbackRefusal(req, url.pathname, state.config, hosts());
        if (refused !== undefined) return refused;
        if (url.pathname === SOCKET_PATH) {
          return upgrade(srv, req, { trusted: url.searchParams.get('token') === token });
        }
        const proxied = proxy.respond(req, srv);
        if (proxied !== undefined) return proxied;
        const own =
          (await review.respond(req, url.pathname)) ??
          (await changes.respond(req, url.pathname)) ??
          (await tests.respond(url.pathname));
        if (own !== undefined) return own;
        // Storybook 11's manifests and MCP endpoint (`/mcp`) for AI agents
        const manifest = await manifests.respond(req, url.pathname);
        if (manifest !== undefined) return manifest;
        // The manager's hashed files change when it is rebuilt (addons, manager file).
        const asset = manager.asset(url.pathname.slice(1));
        if (asset !== undefined) return new Response(asset);
        const file = await staticFile(state.config.staticDirs, url.pathname);
        if (file === undefined) return notFound(req, url.pathname);
        return new Response(file, { headers: devHeaders(state.config) });
      },
      websocket: socketHandlers(sockets, proxy, link, (ws) => {
        if (state.indexErrors.length > 0)
          ws.send(JSON.stringify({ type: 'error', errors: state.indexErrors }));
        link.open(ws);
        ws.send(JSON.stringify(tests.message()));
      }),
    });

  const server = listen(serve, config.port, exactPort === true);

  // ---- watch: keep the index (and the list of lazy story importers) in sync ----
  const ignored = unwatched(config);
  const rebuild = rebuilder(state, {
    loadConfig: readConfig,
    manager,
    manifests,
    review,
    changes,
    tests,
    broadcast,
  });

  void changes.start(config.root);
  const watcher = await watchProject(
    config.root,
    (name) => isIgnored(state.config.root, ignored, name),
    (filename) => {
      if (isIgnored(state.config.root, ignored, filename)) return;
      rebuild.fileChanged(join(state.config.root, filename));
    },
  );

  const url = `${tls === undefined ? 'http' : 'https'}://${hostname}:${String(server.port)}/`;
  warnIfOpen(hostname);
  const count = Object.values(first.index.entries).filter((e) => e.type === 'story').length;
  const shown = config.previewOnly ? previewOnlyUrl(url) : url;
  log.ready(shown, Math.round(performance.now() - t0), count, state.files.length);
  if (first.errors.length > 0) log.error(first.errors.join('\n'));

  return {
    url,
    server,
    errors: first.errors,
    rebuild: () => rebuild.next(),
    async close() {
      watcher.close();
      changes.close();
      link.close();
      rebuild.close();
      await tests.close();
      await server.stop(true);
    },
  };
}
