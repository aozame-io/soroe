const noColor = process.env['NO_COLOR'];
const tty = process.stdout.isTTY && (noColor === undefined || noColor === '');
const c =
  (code: number) =>
  (s: string): string =>
    tty ? `\u001B[${code}m${s}\u001B[0m` : s;
const bold = c(1);
const dim = c(2);
const red = c(31);
const green = c(32);
const cyan = c(36);
const magenta = c(35);
const tag = magenta('◆ web-catalog');

/** Storybook's `--loglevel` values, most to least verbose. */
export const LOG_LEVELS = ['trace', 'debug', 'info', 'warn', 'error', 'silent'] as const;
export type LogLevel = (typeof LOG_LEVELS)[number];

let level: number = LOG_LEVELS.indexOf('info');
const shows = (l: LogLevel): boolean => LOG_LEVELS.indexOf(l) >= level;

export function isLogLevel(value: unknown): value is LogLevel {
  return LOG_LEVELS.some((l) => l === value);
}

let fromCli = false;

/**
 * Messages below `l` are not printed. The CLI's `--loglevel` / `--quiet` / `--debug` win over the
 * config's `logLevel`, which only applies when the command line set none.
 */
export function setLogLevel(l: LogLevel, source: 'cli' | 'config' = 'cli'): void {
  if (source === 'config' && fromCli) return;
  if (source === 'cli') fromCli = true;
  level = LOG_LEVELS.indexOf(l);
}

export const log = {
  bold,
  dim,
  debug: (msg: string) => {
    if (shows('debug')) console.log(`${tag} ${dim('debug')} ${msg}`);
  },
  info: (msg: string) => {
    if (shows('info')) console.log(`${tag} ${msg}`);
  },
  warn: (msg: string) => {
    if (shows('warn')) console.warn(`${tag} ${c(33)('warn')} ${msg}`);
  },
  error: (msg: string) => {
    if (shows('error')) console.error(`${tag} ${red('error')} ${msg}`);
  },
  /** The dev server's address: printed even with `--quiet` (only `error` / `silent` hide it). */
  ready(url: string, ms: number, stories: number, files: number) {
    if (!shows('warn')) return;
    console.log(`\n  ${tag} ${dim('ready in')} ${bold(`${ms} ms`)}\n`);
    console.log(`  ${green('➜')}  ${bold('Local:')}   ${cyan(url)}`);
    console.log(`  ${green('➜')}  ${dim(`${stories} stories in ${files} files`)}\n`);
  },
};
