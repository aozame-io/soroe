#!/usr/bin/env bun
import { join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import type { TLSOptions } from 'bun';

import { VERSION } from './builder';
import { BuildError } from './buildError';
import { applyLogLevel, HELP, optionalValue, screenshotOptions, tlsOptions } from './cliOptions';
import { openBrowser, previewOnlyUrl, withInitialPath } from './cliUrls';
import { type ConfigOverrides, loadConfig } from './config';
import { encodeStories, serveBunfig, STORIES_ENV, VITE_ENV } from './devBunfig';
import { buildIndex } from './indexer';
import { log } from './log';
import { encodeMocks, MOCKS_ENV } from './mocking/modules';
import { serveDir, serverUrl } from './serveStatic';
import type { ScreenshotOptions } from './visualRunner';
import { viteServe, withVite } from './vite';

type Options = {
  cwd: string;
  positionals: string[];
  exactPort: boolean;
  initialPath: string | undefined;
  smokeTest: boolean;
  check: boolean;
  review: string | undefined;
  mcp: string | undefined;
  statsJson: string | boolean | undefined;
  tls: TLSOptions | undefined;
  browser: string | undefined;
  maxWorkers: number | undefined;
  changed: true | string | undefined;
  screenshots: ScreenshotOptions | undefined;
  coverageDir: string | undefined;
  host: string | undefined;
  open: boolean;
  overrides: ConfigOverrides;
};

/**
 * Bun's dev server reads bundler plugins only from the bunfig loaded when the process starts, and
 * resolves them from the bunfig's folder. So `dev` runs itself again, in the project folder, with
 * a generated bunfig: the project's own plugins plus ours (hot story updates, module mocks).
 */
async function restartWithPlugins(o: Options): Promise<number | undefined> {
  if (process.env[STORIES_ENV] !== undefined) return undefined;
  const config = await withVite(await loadConfig(o.cwd, o.overrides), 'development');
  const { vite } = config;
  const userBunfig = Bun.file(join(o.cwd, 'bunfig.toml'));
  const text = (await userBunfig.exists()) ? await userBunfig.text() : '';
  const bunfig = join(config.cacheDir, 'bunfig.toml');
  const react = config.renderer === 'react';
  const code = serveBunfig(text, o.cwd, config.mocks.length > 0, react, viteServe(vite));
  const prev = await Bun.file(bunfig)
    .text()
    .catch(() => '');
  if (prev !== code) await Bun.write(bunfig, code);
  const args = [`--config=${bunfig}`, ...process.argv.slice(1), '--cwd', o.cwd];
  const env: Record<string, string | undefined> = {
    ...process.env,
    [STORIES_ENV]: encodeStories(config.root, config.stories),
  };
  if (vite !== undefined)
    env[VITE_ENV] = JSON.stringify({ root: config.root, configDir: o.overrides.configDir });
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
  const srv = await startDevServer({
    cwd: o.cwd,
    host: o.host,
    exactPort: o.exactPort,
    tls: o.tls,
    ...o.overrides,
  });
  if (o.smokeTest) {
    await srv.close();
    if (srv.errors.length > 0) log.error(srv.errors.join('\n'));
    return process.exit(srv.errors.length > 0 ? 1 : 0);
  }
  if (o.open) openBrowser(pageUrl(srv.url, o.initialPath, o.overrides.previewOnly === true));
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
  const has = (page: string) => Bun.file(resolve(root, page)).exists();
  // A `build --preview-only` has no manager page
  const previewOnly = !(await has('index.html'));
  if (previewOnly && !(await has('iframe.html'))) {
    throw new Error(`No build found in ${root}. Run "soroe build" first.`);
  }
  const server = serveDir(root, {
    port: config.port,
    hostname: o.host ?? 'localhost',
    tls: o.tls,
    mcp: async (req) => {
      const { previewMcp } = await import('./tools/previewMcp');
      return previewMcp(req, root, o.host);
    },
  });
  const url = serverUrl(server);
  log.info(`serving ${root} at ${log.bold(pageUrl(url, undefined, previewOnly))}`);
  if (o.open) openBrowser(pageUrl(url, o.initialPath, previewOnly));
}

const pageUrl = (url: string, path: string | undefined, previewOnly: boolean): string =>
  previewOnly ? previewOnlyUrl(url, path) : withInitialPath(url, path);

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
    const { cwd, statsJson, check, review, mcp } = o;
    await buildStatic({ cwd, statsJson, check, review, mcp, ...o.overrides });
  },
  preview: servePreview,
  index: printIndex,
  init: async (o) => {
    if (o.positionals[1] === 'addon') {
      const { initAddon } = await import('./initAddon');
      return initAddon(o.cwd, o.positionals[2]);
    }
    const { init } = await import('./init');
    return init(o.cwd);
  },
  test: async (o) => {
    const { runTests } = await import('./runner');
    const { passed, failed, skipped, coverage } = await runTests({
      cwd: o.cwd,
      filter: o.positionals[1],
      browser: o.browser,
      maxWorkers: o.maxWorkers,
      changed: o.changed,
      screenshots: o.screenshots,
      coverageDir: o.coverageDir,
      ...o.overrides,
    });
    if (coverage !== undefined && o.coverageDir !== undefined) {
      console.log(coverage.table);
      log.info(`coverage written to ${relative(o.cwd, o.coverageDir) || '.'}`);
    }
    const parts = [`${String(passed)} passed`, `${String(failed)} failed`];
    if (skipped > 0) parts.push(`${String(skipped)} skipped`);
    log.info(parts.join(', '));
    if (failed > 0) process.exitCode = 1;
  },
};

async function main(args: string[]): Promise<void> {
  if (args[0] === 'tools') {
    const { runTools } = await import('./tools/cli');
    process.exitCode = await runTools(args.slice(1));
    return;
  }
  if (args[0] === 'mcp') {
    const { runMcp } = await import('./tools/stdio');
    process.exitCode = await runMcp(args.slice(1));
    return;
  }
  if (args[0] === 'skills') {
    const { runSkills } = await import('./skills/cli');
    process.exitCode = await runSkills(args.slice(1));
    return;
  }
  const { values, positionals } = parseArgs({
    args: optionalValue(optionalValue(args, '--stats-json'), '--changed'),
    allowPositionals: true,
    options: {
      cwd: { type: 'string' },
      'config-dir': { type: 'string', short: 'c' },
      port: { type: 'string', short: 'p' },
      host: { type: 'string' },
      out: { type: 'string', short: 'o' },
      renderer: { type: 'string' },
      browser: { type: 'string' },
      maxWorkers: { type: 'string' },
      changed: { type: 'string' },
      visual: { type: 'boolean', default: false },
      update: { type: 'boolean', short: 'u', default: false },
      snapshots: { type: 'string' },
      report: { type: 'string' },
      missing: { type: 'string' },
      coverage: { type: 'boolean', default: false },
      'coverage-directory': { type: 'string' },
      open: { type: 'boolean', default: false },
      'no-open': { type: 'boolean', default: false },
      'initial-path': { type: 'string' },
      compare: { type: 'string' },
      review: { type: 'string' },
      mcp: { type: 'string' },
      'exact-port': { type: 'boolean', default: false },
      https: { type: 'boolean', default: false },
      'ssl-cert': { type: 'string' },
      'ssl-key': { type: 'string' },
      'ssl-ca': { type: 'string' },
      ci: { type: 'boolean', default: false },
      docs: { type: 'boolean', default: false },
      'preview-only': { type: 'boolean', default: false },
      test: { type: 'boolean', default: false },
      check: { type: 'boolean', default: false },
      'smoke-test': { type: 'boolean', default: false },
      'stats-json': { type: 'string' },
      loglevel: { type: 'string' },
      quiet: { type: 'boolean', default: false },
      debug: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
      version: { type: 'boolean', short: 'v', default: false },
    },
  });
  if (values.help) {
    console.log(HELP);
    return;
  }
  applyLogLevel(values);
  if (values['no-open'])
    log.warn('--no-open is deprecated and ignored: the browser opens only with --open');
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
    maxWorkers: values.maxWorkers === undefined ? undefined : Number(values.maxWorkers),
    changed: values.changed === '' ? true : values.changed,
    screenshots: screenshotOptions(values),
    coverageDir: values.coverage
      ? resolve(
          values['coverage-directory'] ??
            join(values.cwd ?? process.cwd(), 'coverage', 'storybook'),
        )
      : undefined,
    host: values.host,
    open: values.open && !values.ci && !values['smoke-test'],
    exactPort: values['exact-port'],
    initialPath: values['initial-path'],
    check: values.check,
    review: values.review,
    mcp: values.mcp,
    smokeTest: values['smoke-test'],
    statsJson: values['stats-json'] === '' ? true : values['stats-json'],
    tls: values.https ? tlsOptions(values) : undefined,
    overrides: {
      port: values.port === undefined ? undefined : Number(values.port),
      renderer: values.renderer,
      outDir: values.out,
      docsMode: values.docs ? true : undefined,
      test: values.test,
      previewOnly: values['preview-only'],
      configDir: values['config-dir'],
      compare: values.compare,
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
