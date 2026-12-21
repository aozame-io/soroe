// Helpers shared by the measuring scripts.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

import { chromium, type Browser } from '@playwright/test';

import { TOOLS, type Tool } from './tools';

export const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

/** Reads one of the JSON files this bench writes itself (no outside input). */
// oxlint-disable-next-line typescript/no-unnecessary-type-parameters -- 呼ぶ側がファイルの形を決める
export function readJson<T>(file: string): T {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- このベンチ自身が書いたファイルだけを読む
  return JSON.parse(readFileSync(file, 'utf8')) as T;
}

export const median = (xs: readonly number[]): number => {
  const s = xs.toSorted((a, b) => a - b);
  return s[Math.floor(s.length / 2)] ?? Number.NaN;
};

/** The tools named on the command line (all of them when none are). */
export function pickTools(names: readonly string[]): Tool[] {
  const unknown = names.filter((n) => !TOOLS.some((t) => t.name === n));
  if (unknown.length > 0) throw new Error(`unknown tool(s): ${unknown.join(', ')}`);
  return TOOLS.filter((t) => names.length === 0 || names.includes(t.name));
}

/** Environment for the tools: no telemetry, no update checks, no browser opening. */
export const toolEnv = (): Record<string, string | undefined> => ({
  ...process.env,
  STORYBOOK_DISABLE_TELEMETRY: '1',
  BROWSER: 'none',
  CI: '1',
});

/** Runs a command to the end; throws with its output when it fails. Returns the wall time in ms. */
export function run(cmd: readonly string[], cwd: string, env = toolEnv()): number {
  const t0 = performance.now();
  const r = Bun.spawnSync([...cmd], { cwd, env, stdout: 'pipe', stderr: 'pipe' });
  const ms = performance.now() - t0;
  if (r.exitCode !== 0) {
    const out = `${r.stdout.toString()}\n${r.stderr.toString()}`.slice(-3000);
    throw new Error(`${cmd.join(' ')} failed in ${cwd} (exit ${String(r.exitCode)}):\n${out}`);
  }
  return ms;
}

/** Bytes under a folder (files only, symlinks not followed). */
export function du(dir: string): number {
  if (!existsSync(dir)) return 0;
  let total = 0;
  for (const e of readdirSync(dir, { withFileTypes: true, recursive: true })) {
    if (e.isFile()) total += statSync(path.join(e.parentPath, e.name)).size;
  }
  return total;
}

export const launch = (): Promise<Browser> => {
  const executablePath = process.env['PW_CHROMIUM'] ?? process.env['BUN_CHROME_PATH'];
  return chromium.launch(
    executablePath === undefined || executablePath === '' ? {} : { executablePath },
  );
};
