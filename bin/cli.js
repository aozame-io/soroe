#!/usr/bin/env node
// @ts-check
/**
 * `soroe` コマンドの入口（package.json の bin）。
 *
 * soroe 本体（src/cli.ts）は Bun で動く。npm / pnpm / yarn で入れた人の手元では
 * このファイルが Node で起動されるので、bun を探して（./findBun.js）本体をその bun で起こし直す。
 * 手元に bun が無ければ、初回に 1 回だけ取ってきてキャッシュに置く（./fetchBun.js）ので、bun を入れていなくても動く。
 *
 * `SOROE_DEBUG=1` で、どの bun を使ったかを標準エラーに出す。
 */
import { spawn, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { explainMissing } from './explainMissing.js';
import { fetchBun, readDist, systemFetchEnv } from './fetchBun.js';
import { findBun, minBunVersion, platformPackages, systemProbe } from './findBun.js';

// yarn 2 以降の PnP（node_modules を作らない入れ方）では、soroe 自身も使う側の部品も zip の中にあり、
// bun はそれを読めない。黙って分かりにくい失敗をさせず、ここで止めて直し方を出す
if ('pnp' in process.versions) {
  console.error(
    [
      "soroe: Yarn Plug'n'Play (PnP) is not supported, because Bun cannot read files inside zip archives.",
      '',
      '  Add this line to .yarnrc.yml and run yarn install again:',
      '    nodeLinker: node-modules',
    ].join('\n'),
  );
  process.exit(1);
}

const pkgUrl = new URL('../package.json', import.meta.url);
const cli = fileURLToPath(new URL('../src/cli.ts', import.meta.url));
/** @type {unknown} */
const pkg = JSON.parse(readFileSync(pkgUrl, 'utf8'));
const minVersion = minBunVersion(pkg);

const probe = systemProbe((command, args) => {
  const res = spawnSync(command, args, { encoding: 'utf8', windowsHide: true });
  return { status: res.status, stdout: res.stdout };
});
/** @type {import('./findBun.js').Found | undefined} */
let located = findBun(probe, { from: fileURLToPath(pkgUrl), minVersion });

if (!located) {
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
    located = fetchBun(io, {
      dist: readDist(),
      names: platformPackages(probe.platform, probe.arch, probe.isMusl()),
    });
  } catch (error) {
    console.error(explainMissing(probe, { from: fileURLToPath(pkgUrl), minVersion }, error));
    process.exit(1);
  }
}
const found = located;

if ((process.env['SOROE_DEBUG'] ?? '') !== '') {
  console.error(`soroe: using bun from ${found.source}: ${found.path}`);
}

const child = spawn(found.path, [cli, ...process.argv.slice(2)], {
  stdio: 'inherit',
  windowsHide: false,
});

// Ctrl-C は端末がプロセスグループごと送るので bun にも届く。こちらは bun の終わりを待つだけにする。
// kill などで「このプロセスにだけ」届いたものは bun に渡す
for (const signal of /** @type {const} */ (['SIGINT', 'SIGTERM', 'SIGHUP'])) {
  process.on(signal, () => {
    if (signal !== 'SIGINT') child.kill(signal);
  });
}

child.on('error', (error) => {
  console.error(`soroe: could not start Bun (${found.path}): ${error.message}`);
  if (found.source === 'env')
    console.error('  Check the path in the SOROE_BUN environment variable.');
  process.exit(1);
});

child.on('exit', (code, signal) => {
  if (signal) {
    // bun と同じシグナルで終わる（呼んだ側が終わり方を見分けられるように）
    process.removeAllListeners(signal);
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 1);
});
