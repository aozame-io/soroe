#!/usr/bin/env node
// @ts-check
/**
 * `soroe` コマンドの入口（package.json の bin）。
 *
 * soroe 本体（src/cli.ts）は Bun で動く。npm / pnpm / yarn で入れた人の手元では
 * このファイルが Node で起動されるので、bun を用意して（./locateBun.js）本体をその bun で起こし直す。
 * 手元に bun が無ければ、初回に 1 回だけ取ってきてキャッシュに置くので、bun を入れていなくても動く。
 *
 * `SOROE_DEBUG=1` で、どの bun を使ったかを標準エラーに出す。
 */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { locateBun } from './locateBun.js';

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

const cli = fileURLToPath(new URL('../src/cli.ts', import.meta.url));

/** @type {import('./findBun.js').Found} */
let found;
try {
  found = locateBun();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}

if ((process.env['SOROE_DEBUG'] ?? '') !== '') {
  console.error(`soroe: using bun from ${found.source}: ${found.path}`);
}

const child = spawn(found.path, [cli, ...process.argv.slice(2)], {
  stdio: 'inherit',
  windowsHide: false,
});

// kill やプロセスを束ねる道具（concurrently、テストランナーが起こすサーバーなど）からのシグナルは「このプロセスにだけ」
// 届くので、bun に渡す。渡さないと、こちらは bun を待ち続け、サーバーがポートを握ったまま残る。
// 端末の Ctrl-C はプロセスグループごと届くので bun には 2 回届くが、本体（src/cli.ts）は 2 回目でも同じように終わる
/** @type {NodeJS.Signals[]} */
const passedOn = ['SIGINT', 'SIGTERM', 'SIGHUP'];
passedOn.forEach((signal) => {
  process.on(signal, () => {
    child.kill(signal);
  });
});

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
