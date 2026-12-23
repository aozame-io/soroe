// @ts-check
/**
 * soroe を動かす bun を用意する: 探して（./findBun.js）、無ければ 1 回だけ取ってくる（./fetchBun.js）。
 * コマンド（./cli.js）と Vitest のプラグイン（./vitest.js）が使う。Node で動く素の JS で書く。
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { explainMissing } from './explainMissing.js';
import { fetchBun, readDist, systemFetchEnv } from './fetchBun.js';
import { findBun, minBunVersion, platformPackages, systemProbe } from './findBun.js';

/**
 * 使う bun。用意できなければ、直し方を書いたエラーを投げる。
 *
 * @param {typeof findBun} [find] 試験で差し替える
 * @returns {import('./findBun.js').Found}
 */
export function locateBun(find = findBun) {
  const pkgUrl = new URL('../package.json', import.meta.url);
  /** @type {unknown} */
  const pkg = JSON.parse(readFileSync(pkgUrl, 'utf8'));
  const from = fileURLToPath(pkgUrl);
  const minVersion = minBunVersion(pkg);
  const probe = systemProbe((command, args) => {
    const res = spawnSync(command, args, { encoding: 'utf8', windowsHide: true });
    return { status: res.status, stdout: res.stdout };
  });
  const located = find(probe, { from, minVersion });
  if (located) return located;
  try {
    const io = systemFetchEnv((command, args, cwd) => {
      // Windows の npm は npm.cmd（シェル経由でしか起こせない）。引数は固定の文字列だけ
      const res = spawnSync(command, args, {
        cwd,
        encoding: 'utf8',
        windowsHide: true,
        shell: process.platform === 'win32',
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      // npm が無いと stdout / stderr は null で返る（型は string）。理由を stderr の代わりに渡す
      const missing = res.error ? `${command} could not be started: ${res.error.message}` : '';
      return { status: res.status, stdout: res.stdout || '', stderr: res.stderr || missing };
    });
    return fetchBun(io, {
      dist: readDist(),
      names: platformPackages(probe.platform, probe.arch, probe.isMusl()),
    });
  } catch (error) {
    throw new Error(explainMissing(probe, { from, minVersion }, error), { cause: error });
  }
}
