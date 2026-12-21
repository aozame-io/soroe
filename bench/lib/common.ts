import {
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { cpus, totalmem } from 'node:os';
import { dirname, join, resolve } from 'node:path';

// Helpers shared by the bench entry scripts (run.ts, ci.ts, apps.ts, ...).
import { $ } from 'bun';

import { BUN_VERSION, PLAYWRIGHT_VERSION, WC_REF, WC_REPO } from '../versions';

/** bench/ */
export const BENCH = resolve(import.meta.dir, '..');
/** the soroe checkout bench/ lives in */
export const REPO = resolve(BENCH, '..');

/** An environment variable, or the default when unset or empty (like `${X:-default}`). */
export function env(name: string, fallback: string): string {
  const v = process.env[name];
  return v === undefined || v === '' ? fallback : v;
}

/** An environment variable that must be set (like `${X:?}`). */
export function needEnv(name: string, hint = ''): string {
  const v = process.env[name];
  if (v === undefined || v === '') {
    console.error(`${name} is not set${hint ? `: ${hint}` : ''}`);
    process.exit(1);
  }
  return v;
}

/** A space-separated list from the environment (TOOLS="a b c"). */
export function words(value: string): string[] {
  return value.split(/\s+/u).filter(Boolean);
}

export function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

export function median(values: number[]): number {
  const s = values.toSorted((a, b) => a - b);
  return s[Math.floor((s.length - 1) / 2)] ?? Number.NaN;
}

/** Stops unless the bun running this script is the pinned one. */
export function requireBun(): void {
  if (Bun.version !== BUN_VERSION) {
    console.error(`bun ${BUN_VERSION} required (found ${Bun.version})`);
    process.exit(1);
  }
}

/** Playwright is resolved from NODE_PATH (a global install, see README): sets it and checks it loads. */
export async function requirePlaywright(check = true): Promise<void> {
  if (!process.env['NODE_PATH']) process.env['NODE_PATH'] = (await $`npm root -g`.text()).trim();
  if (!check) return;
  if ((await $`node -e ${"require('playwright')"}`.quiet().nothrow()).exitCode !== 0) {
    console.error(
      `playwright not found: npm i -g playwright@${PLAYWRIGHT_VERSION} && npx playwright install chromium`,
    );
    process.exit(1);
  }
}

/** Runs a bench step with the current process.env, output passed through; throws if it fails. */
export function run(cmd: string[], cwd?: string, extraEnv: Record<string, string> = {}): void {
  const p = Bun.spawnSync(cmd, {
    cwd: cwd ?? process.cwd(),
    env: { ...process.env, ...extraEnv },
    stdio: ['inherit', 'inherit', 'inherit'],
  });
  if (p.exitCode !== 0) throw new Error(`failed (${String(p.exitCode)}): ${cmd.join(' ')}`);
}

/** Like run(), but stdout goes to a file (`cmd >file`). */
export function runTo(
  file: string,
  cmd: string[],
  cwd?: string,
  extraEnv: Record<string, string> = {},
): void {
  const p = Bun.spawnSync(cmd, {
    cwd: cwd ?? process.cwd(),
    env: { ...process.env, ...extraEnv },
    stdio: ['inherit', 'pipe', 'inherit'],
  });
  writeFileSync(file, p.stdout);
  if (p.exitCode !== 0) throw new Error(`failed (${String(p.exitCode)}): ${cmd.join(' ')}`);
}

/**
 * Puts the soroe under test at <dest> and returns its path.
 *   default      this checkout (the repository the bench/ folder is in), linked
 *   WC_DIR=<dir> another checkout, linked
 *   WC_REF=<sha> that commit of WC_REPO, cloned into <dest>
 */
export async function soroeCheckout(dest: string): Promise<string> {
  mkdirSync(dirname(dest), { recursive: true });
  const wcDir = process.env['WC_DIR'] ?? '';
  if (WC_REF !== '' && wcDir === '') {
    if (isSymlink(dest)) rmSync(dest);
    if (!existsSync(join(dest, '.git'))) await $`git clone -q --no-checkout ${WC_REPO} ${dest}`;
    await $`git -C ${dest} fetch -q origin ${WC_REF}`;
    await $`git -C ${dest} checkout -q --detach FETCH_HEAD`;
    await $`bun install --frozen-lockfile`.cwd(dest).quiet();
    await $`bun scripts/vendor.ts`.cwd(dest).quiet();
  } else {
    const src = resolve(wcDir === '' ? REPO : wcDir);
    if (src !== resolve(dest)) {
      rmSync(dest, { recursive: true, force: true });
      symlinkSync(src, dest);
    }
  }
  return dest;
}

function isSymlink(path: string): boolean {
  try {
    return lstatSync(path).isSymbolicLink();
  } catch {
    return false;
  }
}

/** `ln -sfn target link` */
export function forceLink(target: string, link: string): void {
  rmSync(link, { recursive: true, force: true });
  symlinkSync(target, link);
}

/**
 * node_modules/soroe, @soroe/soroe and @soroe/addon-* -> the soroe checkout (default $WORK/soroe).
 * The fixtures don't list soroe in package.json: its root package.json has workspace:* devDependencies,
 * which a file: dependency can't install.
 */
export function linkSoroe(dir: string, src = join(needEnv('WORK'), 'soroe')): void {
  mkdirSync(join(dir, 'node_modules/@soroe'), { recursive: true });
  forceLink(src, join(dir, 'node_modules/soroe'));
  // the package is @soroe/soroe; node_modules/soroe stays for the paths the bench scripts use (node_modules/soroe/src/cli.ts)
  forceLink(src, join(dir, 'node_modules/@soroe/soroe'));
  for (const p of ['addon-mdx', 'addon-a11y'])
    forceLink(join(src, 'packages', p), join(dir, 'node_modules/@soroe', p));
  mkdirSync(join(dir, 'node_modules/.bin'), { recursive: true });
  forceLink('../soroe/bin/cli.js', join(dir, 'node_modules/.bin/soroe'));
}

/** Short commit of a checkout, "-dirty" when it has uncommitted changes. */
export async function label(dir: string): Promise<string> {
  const sha = (await $`git -C ${dir} rev-parse --short HEAD`.text()).trim();
  const clean = (await $`git -C ${dir} diff --quiet`.nothrow()).exitCode === 0;
  return clean ? sha : `${sha}-dirty`;
}

/** npm pack of a soroe checkout into <dest>; returns the tarball (replacing older ones). */
export async function packSoroe(dir: string, dest: string): Promise<string> {
  return await packDir(dir, dest, /^soroe-soroe-.*\.tgz$/u);
}

/**
 * `npm pack` of every addon package in packages/addon-* (split out of the core package:
 * @soroe/addon-a11y, @soroe/addon-mdx), as name → tarball. Empty in older checkouts.
 */
export async function packAddons(dir: string, dest: string): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  const root = join(dir, 'packages');
  if (!existsSync(root)) return out;
  for (const d of readdirSync(root)
    .filter((n) => n.startsWith('addon-'))
    .sort()) {
    const { name } = (await Bun.file(join(root, d, 'package.json')).json()) as { name: string };
    const file = new RegExp(`^${name.replace('@', '').replace('/', '-')}-.*\\.tgz$`, 'u');
    out[name] = await packDir(join(root, d), dest, file);
  }
  return out;
}

async function packDir(dir: string, dest: string, old: RegExp): Promise<string> {
  for (const f of readdirSync(dest)) if (old.test(f)) rmSync(join(dest, f));
  const name = (
    await $`npm pack --ignore-scripts --silent --pack-destination ${dest}`.cwd(dir).text()
  ).trim();
  return join(dest, name.split('\n').at(-1) ?? name);
}

/** Machine and runtime versions for a results folder. */
export async function machine(): Promise<Record<string, string | number>> {
  return {
    date: new Date().toISOString().replace(/\.\d+Z$/u, 'Z'),
    cpu: cpus()[0]?.model.trim() ?? '',
    cores: navigator.hardwareConcurrency,
    memGB: Math.floor(totalmem() / 1024 ** 3),
    os: `${process.platform === 'linux' ? 'Linux' : process.platform} ${(await $`uname -r`.text()).trim()}`,
    bun: Bun.version,
    node: (await $`node --version`.text()).trim(),
  };
}

/** Version of a package installed in <dir>/node_modules. */
export async function pkgVersion(dir: string, name: string): Promise<string> {
  return (
    (await Bun.file(join(dir, 'node_modules', name, 'package.json')).json()) as { version: string }
  ).version;
}

/** Story / docs / file counts of a built catalog's index.json. */
export async function indexCounts(dir: string): Promise<Record<string, number>> {
  const j = (await Bun.file(join(dir, 'catalog-static/index.json')).json()) as {
    entries?: Record<string, { type: string; importPath: string }>;
  };
  const e = Object.values(j.entries ?? (j as Record<string, { type: string; importPath: string }>));
  return {
    stories: e.filter((x) => x.type === 'story').length,
    docs: e.filter((x) => x.type === 'docs').length,
    files: new Set(e.map((x) => x.importPath)).size,
  };
}

/** Writes JSON with a trailing newline. */
export function writeJson(file: string, value: unknown): void {
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

/** bench-dev.cjs prints "wc: ..." lines; name them after the variant instead (`sed "s/wc:/<name>:/"`). */
export function relabel(text: string, name: string): string {
  return text
    .split('\n')
    .map((line) => line.replace('wc:', `${name}:`))
    .join('\n');
}
