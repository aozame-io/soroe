import { join, relative, resolve } from 'node:path';

import type { Server, ServerWebSocket, TLSOptions } from 'bun';

import { addonManagers } from './addonEntries';
import { invalidateManager, writeDevIframeHtml, writePreviewEntry } from './builder';
import { changeDetection, type ChangesMessage } from './changeDetection';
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
import { reviewRoutes, type ReviewMessage } from './review/routes';
import { SAVE_STORY_ENDPOINT, saveStoryHandler } from './saveStory/endpoint';
import { serverLink } from './serverChannel';
import { htmlBundle, listen, SOCKET_DATA, type SocketData } from './serverParts';
import { staticFile } from './staticDirs';
import { refreshStyles } from './styles/dev';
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

type ReloadMessage =
  | { type: 'index'; indexChanged: boolean; files: string[] }
  | { type: 'error'; errors: string[] }
  | { type: 'reload' }
  | ReviewMessage
  | ChangesMessage;

/**
 * Dev server built on Bun's full-stack dev server:
 * - the preview iframe is an HTML route, so Bun bundles it on demand, watches the
 *   module graph, shows its error overlay and pushes HMR updates (no full rebuilds);
 * - this process only keeps the story index fresh and tells the manager about it.
 */
export async function startDevServer(opts: DevServerOptions = {}): Promise<DevServer> {
  const { cwd, host, exactPort, tls, ...overrides } = opts;
  let config = await loadConfig(cwd, overrides);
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

  const manifests = manifestRoutes(() => ({ config, index, ready: pending?.promise, host }));
  const sockets = new Set<ServerWebSocket<SocketData>>();
  const broadcast = (msg: ReloadMessage): void => {
    const data = JSON.stringify(msg);
    for (const ws of sockets) ws.send(data);
  };
  // the channel and the statuses shared with the open pages (addons' `experimental_serverChannel`)
  const link = serverLink(sockets);
  await Promise.all(config.addons.flatMap((addon) => addon.serverChannel?.(link.channel) ?? []));
  // the curated review of `soroe tools review create`, shown on the manager's review page
  const review = reviewRoutes(async () => {
    await pending?.promise;
    return index;
  }, broadcast);
  // git change detection: new / modified / related stories in the sidebar
  const changes = changeDetection(async () => {
    await pending?.promise;
    return { config, index };
  }, broadcast);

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
          return new Response(indexJson, {
            headers: {
              'content-type': 'application/json',
              'cache-control': 'no-store',
              'access-control-allow-origin': '*',
            },
          });
        },
      },
      async fetch(req, srv) {
        const url = new URL(req.url);
        if (url.pathname === '/__soroe/ws') {
          const trusted = url.searchParams.get('token') === token;
          return srv.upgrade(req, { data: { trusted } })
            ? undefined
            : new Response('Upgrade failed', { status: 400 });
        }
        const own =
          (await review.respond(req, url.pathname)) ?? (await changes.respond(req, url.pathname));
        if (own !== undefined) return own;
        // Storybook 11's manifests and MCP endpoint (`/mcp`) for AI agents
        const manifest = await manifests.respond(req, url.pathname);
        if (manifest !== undefined) return manifest;
        // The manager's hashed files change when it is rebuilt (addons, manager file).
        const asset = manager.asset(url.pathname.slice(1));
        if (asset !== undefined) return new Response(asset);
        return staticFile(config.staticDirs, url.pathname).then((file) =>
          file === undefined ? new Response('Not found', { status: 404 }) : new Response(file),
        );
      },
      websocket: {
        data: SOCKET_DATA,
        open(ws) {
          sockets.add(ws);
          if (indexErrors.length > 0)
            ws.send(JSON.stringify({ type: 'error', errors: indexErrors }));
          link.open(ws);
        },
        close(ws) {
          sockets.delete(ws);
        },
        message(ws, data) {
          if (ws.data.trusted) link.message(ws, String(data));
        },
      },
    });

  const server = listen(serve, config.port, exactPort === true);

  // ---- watch: keep the index (and the list of lazy story importers) in sync ----
  const ignored = [
    join(config.root, 'node_modules'),
    join(config.root, '.git'),
    config.outDir,
    config.cacheDir,
  ];
  let changed = new Set<string>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const waiters: (() => void)[] = [];
  let pending: PromiseWithResolvers<undefined> | undefined;

  const flush = async (): Promise<void> => {
    const batch = [...changed];
    manifests.invalidate();
    review.filesChanged();
    changes.schedule();
    changed = new Set();
    // CSS made from a changed file (a Sass partial, a component Tailwind read class names from)
    await refreshStyles(config.root, batch);
    const managerFiles = new Set([
      config.manager,
      ...config.addons.flatMap((a) => a.managerEntries),
    ]);
    const configChanged = config.configFile !== undefined && batch.includes(config.configFile);
    const managerKey = (): string => [config.managerMode, ...addonManagers(config)].join('\0');
    const managerBefore = managerKey();
    if (configChanged) {
      const before = JSON.stringify(config.mocks);
      config = await loadConfig(cwd, overrides);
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
    if (indexChanged) {
      const label =
        batch.length === 1 ? relative(config.root, batch[0] ?? '') : `${batch.length} files`;
      log.info(
        `${log.dim(label)} index updated in ${log.bold(`${Math.round(performance.now() - startedAt)}ms`)}`,
      );
    }
    broadcast({ type: 'index', indexChanged, files: batch.map((f) => relative(config.root, f)) });
  };

  const runFlush = async (): Promise<void> => {
    const current = pending;
    pending = undefined;
    try {
      await flush();
    } catch (error) {
      log.error(String(error));
    } finally {
      current?.resolve(undefined);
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
      await server.stop(true);
    },
  };
}
