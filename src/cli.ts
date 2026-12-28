#!/usr/bin/env bun
import { join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import type { TLSOptions } from 'bun';

import { VERSION } from './build/builder';
import { serveDir, serverUrl } from './build/serveStatic';
import { BuildError, UsageError } from './bundler/buildError';
import { CONFIG_ENV, encodeStories, serveBunfig, STORIES_ENV, VITE_ENV } from './bundler/devBunfig';
import {
  applyLogLevel,
  HELP,
  OPTIONS,
  optionalValue,
  reportTests,
  testOptions,
  tlsOptions,
  isUsageError,
} from './cli/cliOptions';
import { checkValues, parsePort } from './cli/cliValues';
import { refusedOption, unknownCommand, unknownOption } from './cli/usageHints';
import { type ConfigOverrides, loadConfig } from './config/config';
import { tellNotes } from './config/configFile';
import { openBrowser, pageUrl } from './dev/cliUrls';
import { buildIndex } from './indexer/indexer';
import { log } from './log';
import { encodeMocks, MOCKS_ENV } from './mocking/modules';
import { parseCompareFlag } from './options/refs';
import { viteServe, withVite } from './vite';

type Options = {
  cwd: string;
  positionals: string[];
  exactPort: boolean;
  initialPath: string | undefined;
  smokeTest: boolean;
  check: boolean;
  review: string[] | undefined;
  mcp: string | undefined;
  statsJson: string | boolean | undefined;
  tls: TLSOptions | undefined;
  browser: string | undefined;
  test: ReturnType<typeof testOptions>;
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
  if (o.overrides.configDir !== undefined) env[CONFIG_ENV] = o.overrides.configDir;
  if (vite !== undefined)
    env[VITE_ENV] = JSON.stringify({ root: config.root, configDir: o.overrides.configDir });
  if (config.mocks.length > 0) env[MOCKS_ENV] = encodeMocks(config.mocks, config.cacheDir);
  const child = Bun.spawn([process.execPath, ...args], {
    cwd: o.cwd,
    stdio: ['inherit', 'inherit', 'inherit'],
    env,
  });
  (['SIGINT', 'SIGTERM'] as const).forEach((signal) => {
    process.on(signal, () => child.kill(signal));
  });
  return child.exited;
}

async function dev(o: Options): Promise<void> {
  const exitCode = await restartWithPlugins(o);
  if (exitCode !== undefined) return process.exit(exitCode);
  const { startDevServer } = await import('./dev/server');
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

async function printIndex(o: Options): Promise<void> {
  const config = await loadConfig(o.cwd, o.overrides);
  tellNotes(config);
  const { index, errors } = await buildIndex(config);
  errors.forEach((e) => {
    log.warn(e);
  });
  console.log(JSON.stringify(index, null, 2));
  if (errors.length > 0) process.exitCode = 1; // its stories are missing: a script must notice
}

const COMMANDS: Record<string, (o: Options) => Promise<void>> = {
  dev,
  build: async (o) => {
    const { buildStatic } = await import('./build/static');
    const { cwd, statsJson, check, review, mcp } = o;
    const built = await buildStatic({ cwd, statsJson, check, review, mcp, ...o.overrides });
    if (check || built.share?.pictures !== true) return;
    const { writeSharePictures } = await import('./runner/sharePictures');
    await writeSharePictures({ ...built, share: built.share });
  },
  preview: servePreview,
  index: printIndex,
  init: async (o) => {
    if (o.positionals[1] === 'addon') {
      const { initAddon } = await import('./cli/initAddon');
      return initAddon(o.cwd, o.positionals[2]);
    }
    const { init } = await import('./cli/init');
    return init(o.cwd);
  },
  figma: async (o) => {
    if (o.positionals[1] !== 'pull')
      throw new UsageError('The Figma command is `soroe figma pull`.');
    const { runPull, TOKEN_ENV } = await import('./figma/pull');
    const { configDir, outDir: out } = o.overrides;
    const done = await runPull({ cwd: o.cwd, configDir, out, token: process.env[TOKEN_ENV] });
    if (!done) process.exitCode = 1;
  },
  test: async (o) => {
    const { runTests } = await import('./runner/runner');
    const { passed, failed, skipped, coverage } = await runTests({
      cwd: o.cwd,
      filter: o.positionals[1],
      browser: o.browser,
      ...o.test,
      coverageDir: o.coverageDir,
      ...o.overrides,
    });
    if (coverage !== undefined && o.coverageDir !== undefined) {
      console.log(coverage.table);
      log.info(`coverage written to ${relative(o.cwd, o.coverageDir) || '.'}`);
    }
    reportTests(o.positionals[1], { passed, failed, skipped });
  },
};

/** The commands that read their own arguments, so they have to come first. */
const OWN_ARGS = ['tools', 'mcp', 'skills'];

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
    options: OPTIONS,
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
  checkValues(values);
  const command = positionals[0] ?? 'dev';
  const run = COMMANDS[command];
  if (run === undefined) {
    if (OWN_ARGS.includes(command))
      throw new UsageError(`Write the command first: soroe ${command} ...`);
    throw new UsageError(unknownCommand(command, [...Object.keys(COMMANDS), ...OWN_ARGS]));
  }
  await run({
    cwd: resolve(values.cwd ?? process.cwd()),
    positionals,
    browser: values.browser,
    test: testOptions(values),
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
      port: values.port === undefined ? undefined : parsePort(values.port),
      renderer: values.renderer,
      outDir: values.out ?? values['output-dir'],
      docsMode: values.docs ? true : undefined,
      test: values.test,
      previewOnly: values['preview-only'],
      configDir: values['config-dir'],
      compare: values.compare?.map(parseCompareFlag),
    },
  });
}

/** Runs one CLI invocation. Failures are logged and set the exit code instead of throwing. */
export async function cli(args: string[]): Promise<void> {
  try {
    await main(args);
  } catch (error) {
    if (error instanceof BuildError) log.error(error.messages.join('\n'));
    else if (isUsageError(error)) {
      const option = refusedOption(error);
      const said =
        option === undefined ? error.message : unknownOption(option, Object.keys(OPTIONS));
      log.error(`${said}\nSee "soroe --help".`);
    } else log.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
    process.exitCode = 1;
  }
}

if (import.meta.main) await cli(Bun.argv.slice(2));
