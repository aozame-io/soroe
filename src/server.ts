import { watch } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

import type { HTMLBundle, Server, ServerWebSocket } from 'bun';

import { buildManager, managerHtml, writeDevIframeHtml, writePreviewEntry } from './builder';
import { loadConfig, type UserConfig } from './config';
import { buildIndex } from './indexer';
import { log } from './log';

export type DevServerOptions = Partial<UserConfig> & {
  cwd?: string;
  host?: string;
};

export type DevServer = {
  url: string;
  server: Server<undefined>;
  close: () => Promise<void>;
  /** Resolves after the next index rebuild finishes (handy in tests). */
  rebuild: () => Promise<void>;
};

type ReloadMessage =
  | { type: 'index'; indexChanged: boolean; files: string[] }
  | { type: 'error'; errors: string[] };

/**
 * Dev server built on Bun's full-stack dev server:
 * - the preview iframe is an HTML route, so Bun bundles it on demand, watches the
 *   module graph, shows its error overlay and pushes HMR updates (no full rebuilds);
 * - this process only keeps the story index fresh and tells the manager about it.
 */
export async function startDevServer(opts: DevServerOptions = {}): Promise<DevServer> {
  const { cwd, host, ...overrides } = opts;
  let config = await loadConfig(cwd, overrides);
  const t0 = performance.now();

  const first = await buildIndex(config);
  let indexJson = JSON.stringify(first.index);
  let {files} = first;
  let indexErrors = first.errors;
  const iframePath = await writeDevIframeHtml(config, files);
  const { default: iframe } = (await import(iframePath)) as { default: HTMLBundle };
  const managerJs = await buildManager();
  let managerDoc = await managerHtml(config, true);

  const sockets = new Set<ServerWebSocket>();
  const broadcast = (msg: ReloadMessage) => {
    const data = JSON.stringify(msg);
    sockets.forEach((ws) => ws.send(data));
  };

  // Index requests wait for an in-flight rebuild, so a preview reloaded by HMR never sees a stale index.
  let pendingIndex: Promise<void> = Promise.resolve();

  const hostname = host ?? 'localhost';
  const serve = (port: number) =>
    Bun.serve({
      port,
      hostname,
      development: { hmr: true, console: true },
      routes: {
        '/iframe.html': iframe,
        '/': () => html(managerDoc),
        '/index.html': () => html(managerDoc),
        '/manager.js': () =>
          new Response(managerJs, {
            headers: { 'content-type': 'text/javascript; charset=utf-8' },
          }),
        '/index.json': async () => {
          await pendingIndex;
          return new Response(indexJson, {
            headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
          });
        },
      },
      async fetch(req, srv) {
        const url = new URL(req.url);
        if (url.pathname === '/__web-catalog/ws') {
          return srv.upgrade(req, { data: undefined })
            ? undefined
            : new Response('Upgrade failed', { status: 400 });
        }
        return staticFile(config.staticDir, url.pathname);
      },
      websocket: {
        open(ws) {
          sockets.add(ws);
          if (indexErrors.length > 0)
            ws.send(JSON.stringify({ type: 'error', errors: indexErrors }));
        },
        close(ws) {
          sockets.delete(ws);
        },
        message() {
          // The manager never sends anything; the socket is one-way.
        },
      },
    });

  const server = listen(serve, config.port);

  // ---- watch: keep the index (and the list of lazy story importers) in sync ----
  const ignored = [
    join(config.root, 'node_modules'),
    join(config.root, '.git'),
    config.outDir,
    config.cacheDir,
  ];
  let changed = new Set<string>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let waiters: (() => void)[] = [];

  const flush = async () => {
    const batch = [...changed];
    changed = new Set();
    if (config.configFile !== undefined && batch.includes(config.configFile)) {
      config = await loadConfig(cwd, overrides);
      managerDoc = await managerHtml(config, true);
      log.info('config reloaded');
    }
    const start = performance.now();
    const res = await buildIndex(config);
    const nextJson = JSON.stringify(res.index);
    const indexChanged = nextJson !== indexJson;
    indexJson = nextJson;
    indexErrors = res.errors;
    if (res.files.join('\n') !== files.join('\n')) {
      files = res.files;
      // Bun's dev server watches the entry too, so new/removed story files hot-reload the preview.
      await writePreviewEntry(config, files);
    }
    const label =
      batch.length === 1 ? relative(config.root, batch[0] ?? '') : `${batch.length} files`;
    if (indexErrors.length > 0) {
      log.error(indexErrors.join('\n'));
      broadcast({ type: 'error', errors: indexErrors });
    } else {
      if (indexChanged)
        log.info(
          `${log.dim(label)} index updated in ${log.bold(`${Math.round(performance.now() - start)}ms`)}`,
        );
      broadcast({ type: 'index', indexChanged, files: batch.map((f) => relative(config.root, f)) });
    }
    const done = waiters;
    waiters = [];
    done.forEach((fn) => fn());
  };

  let release: () => void = () => {
    // nothing pending yet
  };
  const watcher = watch(config.root, { recursive: true }, (_event, filename) => {
    if (filename === null) return;
    const full = join(config.root, filename);
    if (ignored.some((dir) => full === dir || full.startsWith(dir + sep))) return;
    if (filename.split(/[\\/]/u).some((s) => s.startsWith('.') && s !== '.web-catalog')) return;
    if (/~$|\.swp$|\.tmp$/u.test(full)) return;
    changed.add(full);
    clearTimeout(timer);
    const previous = release;
    pendingIndex = new Promise<void>((r) => {
      release = r;
    });
    previous();
    timer = setTimeout(() => {
      const done = release;
      flush()
        .catch((error: unknown) => log.error(String(error)))
        .finally(done);
    }, 25);
  });

  const url = `http://${hostname}:${server.port}/`;
  const count = Object.values(first.index.entries).filter((e) => e.type === 'story').length;
  log.ready(url, Math.round(performance.now() - t0), count, files.length);

  return {
    url,
    server,
    rebuild: () =>
      new Promise<void>((r) => {
        waiters.push(r);
      }),
    async close() {
      watcher.close();
      clearTimeout(timer);
      await server.stop(true);
    },
  };
}

function listen(serve: (port: number) => Server<undefined>, base: number): Server<undefined> {
  const attempt = (port: number): Server<undefined> => {
    try {
      return serve(port);
    } catch (error) {
      if ((error as { code?: string }).code !== 'EADDRINUSE' || port - base >= 20) throw error;
      return attempt(port + 1);
    }
  };
  return attempt(base);
}

async function staticFile(staticDir: string | undefined, pathname: string): Promise<Response> {
  if (staticDir !== undefined) {
    const p = resolve(staticDir, `.${decodeURIComponent(pathname)}`);
    const file = Bun.file(p);
    if (p.startsWith(staticDir + sep) && (await file.exists())) return new Response(file);
  }
  return new Response('Not found', { status: 404 });
}

function html(body: string): Response {
  return new Response(body, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
  });
}
