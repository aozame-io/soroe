/** The CLI's help text and the parsing of its options that need more than `parseArgs`. */
import { availableParallelism } from 'node:os';
import { resolve } from 'node:path';

import type { TLSOptions } from 'bun';

import { UsageError } from '../../compile/bundler/buildError';
import { isLogLevel, log, LOG_LEVELS, setLogLevel } from '../../shared/log';
import { VERSION } from '../build/version';
import type { Shard, TestSummary } from '../runner/runner';
import type { ScreenshotOptions } from '../runner/visualRunner';
import { MISSING_MODES } from '../visual/visualSettings';

/** A wrong option: ours, or one `parseArgs` refused (unknown option, missing value). */
export const isUsageError = (error: unknown): error is Error =>
  error instanceof UsageError ||
  (error instanceof TypeError && String(Reflect.get(error, 'code')).startsWith('ERR_PARSE_ARGS'));

export const HELP = `
${log.bold('soroe')} ${log.dim(`v${VERSION}`)} — Bun-native UI component catalog

${log.bold('Usage')}
  soroe <command> [options]

${log.bold('For coding agents')}
  These finish and print their result. No dev server is needed.
  soroe tools docs list             the components and docs pages, with their ids
  soroe tools docs show --id <id>   props and example stories of one component
  soroe tools test run --changed    test the stories your changes affect (render, play, a11y)
  soroe tools inspect screenshot --storyId <id>
                                    a PNG of one story, to see how a change looks
  soroe skills write-stories        read before writing a story: imports, play functions, mocks
  soroe skills install              write how to use these into the project (AGENTS.md)
  The docs of Soroe itself, as Markdown: https://aozame-io.github.io/soroe/llms.txt

${log.bold('Commands')}
  dev          Start the dev server with live reload (default)
  build        Build a static catalog into --out (default: catalog-static)
  preview      Serve a built static catalog
  test [text]  Render every story in headless Chrome and run play / a11y checks
               (--visual also compares screenshots with the baselines)
  index        Print the story index as JSON
  tools [toolset] [tool]
               Tools for AI agents: component docs from the stories (soroe tools --help)
  mcp <url | dir>
               MCP server over stdio for a published or built catalog (soroe mcp --help)
  skills [id]  Instructions for AI agents (soroe skills install: SKILL.md files + AGENTS.md)
  init         Create a config, preview file and an example story
  init addon [name]
               Create a local addon in addons/<name>/ (manager + preview)

${log.bold('Options')}
  --cwd <dir>        Project root (default: current directory)
  -c, --config-dir <dir>
                     Folder with soroe.config.*, preview.* and manager.* (default: the root's
                     soroe.config.* and .soroe/)
  -p, --port <n>     Port for dev/preview (default: 6006)
  --host <host>      Hostname to bind (default: localhost)
  -o, --out <dir>    Output directory for build (--output-dir is the same)
  --renderer <name>  react | preact | vue | svelte | lit | hono | vanilla | angular | path to a renderer module
  --open             Open the browser after start
  --initial-path <p> dev / preview: the page --open shows first (e.g. /docs/intro--docs)
  --exact-port       dev: fail when the port is taken (default: try the next ones)
  --https            dev / preview: serve over HTTPS with --ssl-cert, --ssl-key (and --ssl-ca)
  --ci               No browser opening (CI mode)
  --docs             dev / build: docs pages only in the sidebar (docs.docsMode)
  --compare <url>    dev / build: compare stories with this catalog, before and after (compare).
                     Several, as <title>=<url>, give points in the past to choose from
  --review <ref>     build: mark the stories changed since this git ref (e.g.
                     origin/main). Several go with the --compare catalogs, in their order
  --mcp <host>       build: add the function that answers /mcp on this host from the built
                     files (cloudflare)
  --preview-only     dev / build: the canvas (iframe.html) without the catalog UI
  --test             build: leave docs pages out, for test runs (build.test)
  --check            build: report whether the catalog builds (exit code 0 or 1), write no output
                     (soroe test makes this check too: a CI job needs only one)
  --smoke-test       dev: exit after a successful start (code 1 if the index has errors)
  --stats-json [dir] build: write Bun's bundle metafile as preview-stats.json (default: --out)
  --loglevel <level> trace | debug | info | warn | error | silent (default: info)
  --quiet            Print warnings and errors only (same as --loglevel warn)
  --debug            Print debug output (same as --loglevel debug)
  --browser <path>   Chrome / Chromium for test (default: BUN_CHROME_PATH or auto)
  --maxWorkers <n>   test: browser pages running stories at once, a number or a share of
                     the CPUs such as 50% (default: CPUs - 1, at least 2 with 2 CPUs)
  --changed [ref]    test: only stories that uncommitted changes concern; with a git ref (e.g.
                     origin/main) also what the branch committed since it forked from it
  --shard <i>/<n>    test: only part i of n equal parts of the stories (1/3, 2/3, 3/3), to
                     spread a run over several machines
  --passWithNoTests  test: succeed when there is no story to test (default: exit code 1)
  --visual           test: screenshot every story and compare with its baseline
  -u, --update       test: write the screenshots as the new baselines (implies --visual)
  --snapshots <dir>  test: baseline folder, used as is (default: __visual__/<platform>)
  --report <dir>     test: visual report folder (default: catalog-visual-report)
  --missing <mode>   test: no baseline yet → write | fail | skip (default: fail on CI, else write)
  --coverage         test: code coverage of your files (lcov.info, coverage-storybook.json)
  --coverage-directory <dir>
                     test: where --coverage writes (default: coverage/storybook)
  -h, --help         Show help
  -v, --version      Show version
`;

/** Every option of `soroe <command>`; `tools`, `mcp` and `skills` read their own. */
export const OPTIONS = {
  cwd: { type: 'string' },
  'config-dir': { type: 'string', short: 'c' },
  port: { type: 'string', short: 'p' },
  host: { type: 'string' },
  out: { type: 'string', short: 'o' },
  'output-dir': { type: 'string' }, // Storybook's name for --out
  renderer: { type: 'string' },
  browser: { type: 'string' },
  maxWorkers: { type: 'string' },
  passWithNoTests: { type: 'boolean', default: false },
  changed: { type: 'string' },
  shard: { type: 'string' },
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
  compare: { type: 'string', multiple: true },
  review: { type: 'string', multiple: true },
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
} as const;

/** `--stats-json` with no value (Storybook's `[dir]`): an empty value, which means "the output". */
export function optionalValue(args: string[], flag: string): string[] {
  return args.flatMap((a, i) => {
    const next = args[i + 1];
    return a === flag && (next === undefined || next.startsWith('-')) ? [a, ''] : [a];
  });
}

export function applyLogLevel(values: {
  loglevel?: string | undefined;
  quiet: boolean;
  debug: boolean;
}): void {
  if (values.loglevel !== undefined) {
    if (!isLogLevel(values.loglevel))
      throw new UsageError(`--loglevel must be one of ${LOG_LEVELS.join(', ')}`);
    setLogLevel(values.loglevel);
  } else if (values.debug) setLogLevel('debug');
  else if (values.quiet) setLogLevel('warn');
}

export function tlsOptions(values: {
  'ssl-cert'?: string | undefined;
  'ssl-key'?: string | undefined;
  'ssl-ca'?: string | undefined;
}): TLSOptions {
  const cert = values['ssl-cert'];
  const key = values['ssl-key'];
  if (cert === undefined || key === undefined)
    throw new UsageError('--https needs --ssl-cert and --ssl-key');
  const ca = values['ssl-ca'];
  return {
    cert: Bun.file(resolve(cert)),
    key: Bun.file(resolve(key)),
    ...(ca === undefined ? {} : { ca: Bun.file(resolve(ca)) }),
  };
}

/** `--maxWorkers`, `--changed`, `--shard` and the screenshot flags of `soroe test`. */
export function testOptions(
  values: Parameters<typeof screenshotOptions>[0] & {
    maxWorkers?: string | undefined;
    changed?: string | undefined;
    shard?: string | undefined;
  },
): {
  maxWorkers: number | undefined;
  changed: string | true | undefined;
  shard: Shard | undefined;
  screenshots: ScreenshotOptions | undefined;
} {
  return {
    maxWorkers: values.maxWorkers === undefined ? undefined : parseWorkers(values.maxWorkers),
    // `--changed` alone: against the uncommitted changes
    changed: values.changed === '' ? true : values.changed,
    shard: values.shard === undefined ? undefined : parseShard(values.shard),
    screenshots: screenshotOptions(values),
  };
}

export function screenshotOptions(values: {
  visual: boolean;
  update: boolean;
  snapshots?: string | undefined;
  report?: string | undefined;
  missing?: string | undefined;
}): ScreenshotOptions | undefined {
  if (!values.visual && !values.update) return undefined;
  const missing = MISSING_MODES.find((m) => m === values.missing);
  if (values.missing !== undefined && missing === undefined)
    throw new UsageError(`--missing must be one of ${MISSING_MODES.join(', ')}`);
  return {
    update: values.update,
    dir: values.snapshots === undefined ? undefined : resolve(values.snapshots),
    reportDir: values.report === undefined ? undefined : resolve(values.report),
    missing,
  };
}

/**
 * `--maxWorkers`: a number of pages, or a share of the CPUs (`50%`), as Jest takes it. Anything else
 * is refused: `Number('50%')` is NaN, and NaN pages ran no story and still reported success.
 */
export function parseWorkers(text: string, cpus = availableParallelism()): number {
  const match = /^(\d+)(%?)$/u.exec(text.trim());
  if (match === null)
    throw new UsageError(
      `--maxWorkers takes a number of pages or a share of the CPUs such as 50% (got "${text}")`,
    );
  const value = Number(match[1]);
  return Math.max(1, match[2] === '%' ? Math.floor((cpus * value) / 100) : value);
}

/** `--shard 2/3`: part 2 of 3, written as Vitest and Jest write it. */
export function parseShard(text: string): Shard {
  const match = /^(\d+)\/(\d+)$/u.exec(text.trim());
  const [index, count] = [Number(match?.[1]), Number(match?.[2])];
  if (match === null || count < 1 || index < 1 || index > count)
    throw new UsageError(
      `--shard takes <part>/<parts> with 1 <= part <= parts, such as 2/3 (got "${text}")`,
    );
  return { index, count };
}

/**
 * The last line of `soroe test`, and its exit code. `stories`: how many the catalog has, whichever
 * of them `--changed` or `--shard` chose.
 */
export function reportTests(
  { passed, failed, skipped, stories }: Omit<TestSummary, 'results'>,
  { filter, passWithNoTests }: { filter: string | undefined; passWithNoTests: boolean },
): void {
  const parts = [`${String(passed)} passed`, `${String(failed)} failed`];
  if (skipped > 0) parts.push(`${String(skipped)} skipped`);
  log.info(parts.join(', '));
  // A mistyped `stories`, or a filter left behind in CI after a rename, must not stay green (Jest
  // and Vitest fail here too)
  const none =
    stories === 0
      ? 'the catalog has no stories to test: check `stories` in the config'
      : filter !== undefined && passed + failed + skipped === 0
        ? `no story matches "${filter}" (the filter is compared with story ids and titles)`
        : undefined;
  if (none !== undefined && !passWithNoTests) {
    log.error(`${none}. To pass anyway: --passWithNoTests`);
    process.exitCode = 1;
  }
  if (failed > 0) process.exitCode = 1;
}
