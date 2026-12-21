#!/usr/bin/env bun
import { resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';

import { BuildError, VERSION } from './builder';
import { loadConfig } from './config';
import { buildIndex } from './indexer';
import { init } from './init';
import { log } from './log';

const HELP = `
${log.bold('web-catalog')} ${log.dim(`v${VERSION}`)} — Bun-native UI component catalog

${log.bold('Usage')}
  web-catalog <command> [options]

${log.bold('Commands')}
  dev          Start the dev server with live reload (default)
  build        Build a static catalog into --out (default: catalog-static)
  preview      Serve a built static catalog
  index        Print the story index as JSON
  init         Create a config, preview file and an example story

${log.bold('Options')}
  --cwd <dir>        Project root (default: current directory)
  -p, --port <n>     Port for dev/preview (default: 6006)
  --host <host>      Hostname to bind (default: localhost)
  -o, --out <dir>    Output directory for build
  --renderer <name>  react | preact | vue | svelte | lit | hono | vanilla | path to a renderer module
  --open             Open the browser after start
  -h, --help         Show help
  -v, --version      Show version
`;

type Options = {
  cwd: string;
  host: string | undefined;
  open: boolean;
  overrides: {
    port?: number | undefined;
    renderer?: string | undefined;
    outDir?: string | undefined;
  };
};

function openBrowser(url: string): void {
  const commands: Partial<Record<NodeJS.Platform, string[]>> = {
    darwin: ['open', url],
    win32: ['cmd', '/c', 'start', url],
  };
  try {
    Bun.spawn(commands[process.platform] ?? ['xdg-open', url], {
      stdout: 'ignore',
      stderr: 'ignore',
    });
  } catch {
    log.warn(`could not open a browser; visit ${url}`);
  }
}

async function dev(o: Options): Promise<void> {
  const { startDevServer } = await import('./server');
  const srv = await startDevServer({ cwd: o.cwd, host: o.host, ...o.overrides });
  if (o.open) openBrowser(srv.url);
  const stop = async (): Promise<void> => {
    await srv.close();
    process.exit(0);
  };
  process.on('SIGINT', () => void stop());
  process.on('SIGTERM', () => void stop());
}

async function servePreview(o: Options): Promise<void> {
  const config = await loadConfig(o.cwd, o.overrides);
  const root = config.outDir;
  if (!(await Bun.file(resolve(root, 'index.html')).exists())) {
    throw new Error(`No build found in ${root}. Run "web-catalog build" first.`);
  }
  const server = Bun.serve({
    port: config.port,
    hostname: o.host ?? 'localhost',
    async fetch(req) {
      const path = decodeURIComponent(new URL(req.url).pathname);
      const full = resolve(root, `.${path.endsWith('/') ? `${path}index.html` : path}`);
      if (full !== root && !full.startsWith(root + sep))
        return new Response('Forbidden', { status: 403 });
      const file = Bun.file(full);
      return (await file.exists())
        ? new Response(file)
        : new Response('Not found', { status: 404 });
    },
  });
  const url = `http://${server.hostname ?? 'localhost'}:${server.port ?? config.port}/`;
  log.info(`serving ${root} at ${log.bold(url)}`);
  if (o.open) openBrowser(url);
}

async function printIndex(o: Options): Promise<void> {
  const config = await loadConfig(o.cwd, o.overrides);
  const { index, errors } = await buildIndex(config);
  for (const e of errors) log.warn(e);
  console.log(JSON.stringify(index, null, 2));
}

const COMMANDS: Record<string, (o: Options) => Promise<void>> = {
  dev,
  build: async (o) => {
    const { buildStatic } = await import('./static');
    await buildStatic({ cwd: o.cwd, ...o.overrides });
  },
  preview: servePreview,
  index: printIndex,
  init: (o) => init(o.cwd),
};

async function main(): Promise<void> {
  const { values, positionals } = parseArgs({
    args: Bun.argv.slice(2),
    allowPositionals: true,
    options: {
      cwd: { type: 'string' },
      port: { type: 'string', short: 'p' },
      host: { type: 'string' },
      out: { type: 'string', short: 'o' },
      renderer: { type: 'string' },
      open: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
      version: { type: 'boolean', short: 'v', default: false },
    },
  });
  if (values.help) {
    console.log(HELP);
    return;
  }
  if (values.version) {
    console.log(VERSION);
    return;
  }
  const run = COMMANDS[positionals[0] ?? 'dev'];
  if (run === undefined) {
    console.log(HELP);
    process.exit(1);
  }
  await run({
    cwd: resolve(values.cwd ?? process.cwd()),
    host: values.host,
    open: values.open,
    overrides: {
      port: values.port === undefined ? undefined : Number(values.port),
      renderer: values.renderer,
      outDir: values.out,
    },
  });
}

try {
  await main();
} catch (error) {
  if (error instanceof BuildError) log.error(error.messages.join('\n'));
  else log.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
  process.exit(1);
}
