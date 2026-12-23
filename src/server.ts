import { join, relative, resolve } from 'node:path';

import type { Server, TLSOptions } from 'bun';

import { addonManagers } from './addonEntries';
import { invalidateManager, writeDevIframeHtml, writePreviewEntry } from './builder';
import { changeDetection } from './changeDetection';
import { previewOnlyUrl } from './cliUrls';
import { loadConfig, type ConfigOverrides } from './config';
import { devManager, previewPage } from './devPages';
import { PACKAGE_DOCGEN_ENDPOINT, packageDocgenHandler } from './docgen/packageEndpoint';
import { RENDER_ENDPOINT } from './frameworks/astro/key';
import { astroHandler } from './frameworks/astro/server';
import { buildIndex } from './indexer';
import { log } from './log';
import { manifestRoutes } from './manifest/serve';
import { MOCKS_ENV } from './mocking/modules';
import { OPEN_IN_EDITOR_ENDPOINT, openInEditorHandler } from './openInEditor';
import { reviewRoutes } from './review/routes';
import { SAVE_STORY_ENDPOINT, saveStoryHandler } from './saveStory/endpoint';
import { serverLink } from './serverChannel';
import {
  htmlBundle,
  listen,
  logIndexUpdate,
  openJson,
  openSockets,
  socketHandlers,
  type SocketData,
  unwatched,
  upgrade,
} from './serverParts';
import { staticFile } from './staticDirs';
import { refreshStyles } from './styles/dev';
import { testWidget } from './testWidget/controller';
import { refreshVite, withVite } from './vite';
import { devProxy } from './vite/devProxy';
import { proxyRules, serverHeaders } from './vite/serverOptions';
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
  let config = await withVite(await loadConfig(cwd, overrides), 'development');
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

  const first = await buildIndex(config);
  let indexJson = JSON.stringify(first.index);
  let { index } = first;
  let { files } = first;
  let indexErrors = first.errors;
  const iframePath = await writeDevIframeHtml(config, files);
  const iframe = htmlBundle(await import(iframePath));
  const token = crypto.randomUUID();
  const manager = await devManager(config, token);
  const preview = previewPage(() => config);

  const { sockets, broadcast } = openSockets();
  /** Set while files changed and the index is not rebuilt yet. */
  let pending: PromiseWithResolvers<undefined> | undefined;
  const current = async () => {
    await pending?.promise;
    return { config, index };
  };
  // the test widget of the sidebar
  const tests = testWidget({ load: current, overrides, broadcast });
  await tests.restore();
  const { runForAgent: runTests } = tests;
  const manifests = manifestRoutes(() => ({
    config,
    index,
    errors: indexErrors,
    ready: pending?.promise,
    host,
    runTests,
  }));
  // the channel and the statuses shared with the open pages (addons' `experimental_serverChannel`)
  const link = serverLink(sockets, { tests: tests.receive });
  await Promise.all(config.addons.flatMap((addon) => addon.serverChannel?.(link.channel) ?? []));
  // the curated review of `soroe tools review create`, shown on the manager's review page
  const review = reviewRoutes(async () => {
    const now = await current();
    return now.index;
  }, broadcast);
  // git change detection: new / modified / related stories in the sidebar
  const changes = changeDetection(current, broadcast);

  let rules = proxyRules(config.vite);
  const proxy = devProxy(() => rules);
  const hostname = host ?? 'localhost';
  const serve = (port: number) =>
    Bun.serve({
      port,
      hostname,
      ...(tls === undefined ? {} : { tls }),
      development: { hmr: true, console: true },
      routes: {
        [preview.bundlePath]: iframe,
        '/iframe.html': preview.respond,
        '/': manager.respond,
        '/index.html': manager.respond,
        // Waits for an in-flight rebuild, so a preview reloaded by HMR never sees a stale index.
        // Astro projects: the preview asks the server for the HTML of `.astro` components
        [RENDER_ENDPOINT]: astroHandler(() => config),
        // "Open in editor" of the manager (Storybook's tool / Alt+Shift+E)
        [OPEN_IN_EDITOR_ENDPOINT]: openInEditorHandler(() => config.root),
        // "Update story" / "Create new story" of the Controls panel
        [SAVE_STORY_ENDPOINT]: saveStoryHandler(async () => {
          await pending?.promise;
          return { root: config.root, index };
        }),
        // Docgen of package components, read when a story needs it (src/docgen/packageEndpoint.ts)
        [PACKAGE_DOCGEN_ENDPOINT]: packageDocgenHandler(() => config.root),
        // Readable from other origins so that another catalog can compose this one (`refs`).
        '/index.json': async () => {
          await pending?.promise;
          return openJson(indexJson);
        },
      },
      async fetch(req, srv) {
        const url = new URL(req.url);
        if (url.pathname === '/__soroe/ws') {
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
        const file = await staticFile(config.staticDirs, url.pathname);
        if (file === undefined) return new Response('Not found', { status: 404 });
        return new Response(file, { headers: serverHeaders(config.vite) });
      },
      websocket: socketHandlers(sockets, proxy, link, (ws) => {
        if (indexErrors.length > 0) ws.send(JSON.stringify({ type: 'error', errors: indexErrors }));
        link.open(ws);
        ws.send(JSON.stringify(tests.message()));
      }),
    });

  const server = listen(serve, config.port, exactPort === true);

  // ---- watch: keep the index (and the list of lazy story importers) in sync ----
  const ignored = unwatched(config);
  let changed = new Set<string>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const waiters: (() => void)[] = [];

  const flush = async (): Promise<void> => {
    const batch = [...changed];
    manifests.invalidate();
    review.filesChanged();
    changes.schedule();
    changed = new Set();
    // CSS made from a changed file (a Sass partial, a component Tailwind read class names from)
    await Promise.all([refreshStyles(config.root, batch), refreshVite(config, batch)]);
    const managerFiles = new Set([
      config.manager,
      ...config.addons.flatMap((a) => a.managerEntries),
    ]);
    const configChanged = config.configFile !== undefined && batch.includes(config.configFile);
    const managerKey = (): string => [config.managerMode, ...addonManagers(config)].join('\0');
    const managerBefore = managerKey();
    if (configChanged) {
      const before = JSON.stringify(config.mocks);
      config = await withVite(await loadConfig(cwd, overrides), 'development');
      rules = proxyRules(config.vite);
      if (JSON.stringify(config.mocks) !== before)
        log.warn('mocks changed: restart the dev server');
      manager.refresh(config);
      // The addon list may have changed: regenerate the preview entry so Bun hot-reloads it.
      await writePreviewEntry(config, files);
      log.info('config reloaded');
    }
    // The manager is not hot-reloaded: rebuild it and have the open pages reload.
    if (managerKey() !== managerBefore || batch.some((f) => managerFiles.has(f))) {
      invalidateManager();
      await manager.rebuild(config);
      broadcast({ type: 'reload' });
    }
    const startedAt = performance.now();
    const res = await buildIndex(config);
    const nextJson = JSON.stringify(res.index);
    const indexChanged = nextJson !== indexJson;
    indexJson = nextJson;
    ({ index } = res);
    indexErrors = res.errors;
    if (res.files.join('\n') !== files.join('\n') || batch.some((f) => f.endsWith('.mdx'))) {
      ({ files } = res);
      // Bun's dev server watches the entry too, so new/removed story files hot-reload the preview.
      await writePreviewEntry(config, files);
    }
    if (indexErrors.length > 0) {
      log.error(indexErrors.join('\n'));
      broadcast({ type: 'error', errors: indexErrors });
      return;
    }
    const changedFiles = batch.map((f) => relative(config.root, f));
    if (indexChanged) logIndexUpdate(changedFiles, performance.now() - startedAt);
    broadcast({ type: 'index', indexChanged, files: changedFiles });
    void tests.filesChanged(batch);
  };

  const runFlush = async (): Promise<void> => {
    const rebuilt = pending;
    pending = undefined;
    try {
      await flush();
    } catch (error) {
      log.error(String(error));
    } finally {
      rebuilt?.resolve(undefined);
      for (const fn of waiters.splice(0)) fn();
    }
  };

  void changes.start(config.root);
  const watcher = await watchProject(
    config.root,
    (name) => isIgnored(config.root, ignored, name),
    (filename) => {
      if (isIgnored(config.root, ignored, filename)) return;
      changed.add(join(config.root, filename));
      // Index requests made from now on wait for this rebuild.
      pending ??= Promise.withResolvers<undefined>();
      clearTimeout(timer);
      timer = setTimeout(() => void runFlush(), 25);
    },
  );

  const url = `${tls === undefined ? 'http' : 'https'}://${hostname}:${String(server.port)}/`;
  const count = Object.values(first.index.entries).filter((e) => e.type === 'story').length;
  const shown = config.previewOnly ? previewOnlyUrl(url) : url;
  log.ready(shown, Math.round(performance.now() - t0), count, files.length);

  return {
    url,
    server,
    errors: first.errors,
    rebuild: async () => {
      const next = Promise.withResolvers<undefined>();
      waiters.push(() => next.resolve(undefined));
      await next.promise;
    },
    async close() {
      watcher.close();
      changes.close();
      link.close();
      clearTimeout(timer);
      await tests.close();
      await server.stop(true);
    },
  };
}
