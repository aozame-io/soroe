#!/usr/bin/env bun
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { BuildError, VERSION } from './builder';
import { loadConfig } from './config';
import { encodeStories, serveBunfig, STORIES_ENV } from './devBunfig';
import { buildIndex } from './indexer';
import { init } from './init';
import { initAddon } from './initAddon';
import { log } from './log';
import { encodeMocks, MOCKS_ENV } from './mocking/modules';
import { serveDir, serverUrl } from './serveStatic';
import { MISSING_MODES } from './visual';
import type { ScreenshotOptions } from './visualRunner';

const HELP = `
${log.bold('web-catalog')} ${log.dim(`v${VERSION}`)} — Bun-native UI component catalog

${log.bold('Usage')}
  web-catalog <command> [options]

${log.bold('Commands')}
  dev          Start the dev server with live reload (default)
  build        Build a static catalog into --out (default: catalog-static)
  preview      Serve a built static catalog
  test [text]  Render every story in headless Chrome and run play / a11y checks
               (--visual also compares screenshots with the baselines)
  index        Print the story index as JSON
  init         Create a config, preview file and an example story
  init addon [name]
               Create a local addon in addons/<name>/ (manager + preview)

${log.bold('Options')}
  --cwd <dir>        Project root (default: current directory)
  -p, --port <n>     Port for dev/preview (default: 6006)
  --host <host>      Hostname to bind (default: localhost)
  -o, --out <dir>    Output directory for build
  --renderer <name>  react | preact | vue | svelte | lit | hono | vanilla | path to a renderer module
  --open             Open the browser after start
  --browser <path>   Chrome / Chromium for test (default: BUN_CHROME_PATH or auto)
  --max-workers <n>  test: browser tabs running stories side by side (default: CPU cores, max 8)
  --visual           test: screenshot every story and compare with its baseline
  -u, --update       test: write the screenshots as the new baselines (implies --visual)
  --snapshots <dir>  test: baseline folder, used as is (default: __visual__/<platform>)
  --report <dir>     test: visual report folder (default: catalog-visual-report)
  --missing <mode>   test: no baseline yet → write | fail | skip (default: fail on CI, else write)
  -h, --help         Show help
  -v, --version      Show version
`;

type Options = {
  cwd: string;
  positionals: string[];
  browser: string | undefined;
  maxWorkers: number | undefined;
  screenshots: ScreenshotOptions | undefined;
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

/**
 * Bun's dev server reads bundler plugins only from the bunfig loaded when the process starts, and
 * resolves them from the bunfig's folder. So `dev` runs itself again, in the project folder, with
 * a generated bunfig: the project's own plugins plus ours (hot story updates, module mocks).
 */
async function restartWithPlugins(o: Options): Promise<number | undefined> {
  if (process.env[STORIES_ENV] !== undefined) return undefined;
  const config = await loadConfig(o.cwd, o.overrides);
  const userBunfig = Bun.file(join(o.cwd, 'bunfig.toml'));
  const text = (await userBunfig.exists()) ? await userBunfig.text() : '';
  const bunfig = join(config.cacheDir, 'bunfig.toml');
  const code = serveBunfig(text, o.cwd, config.mocks.length > 0);
  const prev = await Bun.file(bunfig)
    .text()
    .catch(() => '');
  if (prev !== code) await Bun.write(bunfig, code);
  const args = [`--config=${bunfig}`, ...process.argv.slice(1), '--cwd', o.cwd];
  const env: Record<string, string | undefined> = {
    ...process.env,
    [STORIES_ENV]: encodeStories(config.root, config.stories),
  };
  if (config.mocks.length > 0) env[MOCKS_ENV] = encodeMocks(config.mocks, config.cacheDir);
  const child = Bun.spawn([process.execPath, ...args], {
    cwd: o.cwd,
    stdio: ['inherit', 'inherit', 'inherit'],
    env,
  });
  for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => child.kill(signal));
  return child.exited;
}

async function dev(o: Options): Promise<void> {
  const exitCode = await restartWithPlugins(o);
  if (exitCode !== undefined) return process.exit(exitCode);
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
  const server = serveDir(root, { port: config.port, hostname: o.host ?? 'localhost' });
  const url = serverUrl(server);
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
  init: (o) => (o.positionals[1] === 'addon' ? initAddon(o.cwd, o.positionals[2]) : init(o.cwd)),
  test: async (o) => {
    const { runTests } = await import('./runner');
    const { passed, failed, skipped } = await runTests({
      cwd: o.cwd,
      filter: o.positionals[1],
      browser: o.browser,
      maxWorkers: o.maxWorkers,
      screenshots: o.screenshots,
      ...o.overrides,
    });
    const parts = [`${String(passed)} passed`, `${String(failed)} failed`];
    if (skipped > 0) parts.push(`${String(skipped)} skipped`);
    log.info(parts.join(', '));
    if (failed > 0) process.exitCode = 1;
  },
};

function screenshotOptions(values: {
  visual: boolean;
  update: boolean;
  snapshots?: string | undefined;
  report?: string | undefined;
  missing?: string | undefined;
}): ScreenshotOptions | undefined {
  if (!values.visual && !values.update) return undefined;
  const missing = MISSING_MODES.find((m) => m === values.missing);
  if (values.missing !== undefined && missing === undefined)
    throw new Error(`--missing must be one of ${MISSING_MODES.join(', ')}`);
  return {
    update: values.update,
    dir: values.snapshots === undefined ? undefined : resolve(values.snapshots),
    reportDir: values.report === undefined ? undefined : resolve(values.report),
    missing,
  };
}

function workers(value: string | undefined): number | undefined {
  if (value === undefined) return undefined;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) throw new Error('--max-workers must be a whole number ≥ 1');
  return n;
}

async function main(args: string[]): Promise<void> {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      cwd: { type: 'string' },
      port: { type: 'string', short: 'p' },
      host: { type: 'string' },
      out: { type: 'string', short: 'o' },
      renderer: { type: 'string' },
      browser: { type: 'string' },
      'max-workers': { type: 'string' },
      visual: { type: 'boolean', default: false },
      update: { type: 'boolean', short: 'u', default: false },
      snapshots: { type: 'string' },
      report: { type: 'string' },
      missing: { type: 'string' },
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
    process.exitCode = 1;
    return;
  }
  await run({
    cwd: resolve(values.cwd ?? process.cwd()),
    positionals,
    browser: values.browser,
    maxWorkers: workers(values['max-workers']),
    screenshots: screenshotOptions(values),
    host: values.host,
    open: values.open,
    overrides: {
      port: values.port === undefined ? undefined : Number(values.port),
      renderer: values.renderer,
      outDir: values.out,
    },
  });
}

/** Runs one CLI invocation. Failures are logged and set the exit code instead of throwing. */
export async function cli(args: string[]): Promise<void> {
  try {
    await main(args);
  } catch (error) {
    if (error instanceof BuildError) log.error(error.messages.join('\n'));
    else log.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
    process.exitCode = 1;
  }
}

if (import.meta.main) await cli(Bun.argv.slice(2));
