#!/usr/bin/env node
// @ts-check
/**
 * `web-catalog` コマンドの入口（package.json の bin）。
 *
 * web-catalog 本体（src/cli.ts）は Bun で動く。npm / pnpm / yarn で入れた人の手元では
 * このファイルが Node で起動されるので、bun を探して（./findBun.js）本体をその bun で起こし直す。
 * bun はパッケージの依存に入れてあるので、手元に bun を入れていなくても動く。
 *
 * `WEB_CATALOG_DEBUG=1` で、どの bun を使ったかを標準エラーに出す。
 */
import { spawn, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { findBun, minBunVersion, systemProbe } from './findBun.js';

// yarn 2 以降の PnP（node_modules を作らない入れ方）では、web-catalog 自身も使う側の部品も zip の中にあり、
// bun はそれを読めない。黙って分かりにくい失敗をさせず、ここで止めて直し方を出す
if ('pnp' in process.versions) {
  console.error(
    [
      'web-catalog: Yarn の Plug\'n\'Play（PnP）では動きません。bun が zip の中のファイルを読めないためです。',
      '',
      '  .yarnrc.yml に次の 1 行を書いて、yarn install し直してください。',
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
const found = findBun(probe, { from: fileURLToPath(pkgUrl), minVersion });

if (!found) {
  console.error(
    [
      `web-catalog: bun ${minVersion} 以上が見つかりませんでした。`,
      '',
      '  依存の @oven/bun-<OS>-<CPU>（optionalDependencies）が入っていない可能性があります。',
      '  --no-optional / --omit=optional を付けずに入れ直すか、bun を入れて PATH に置いてください。',
      '  別の OS で作ったロックファイルから入れた場合は、この OS 用が抜けていることがあります（入れ直してください）。',
      '    https://bun.com/docs/installation',
      '  bun の場所を直接指定するなら WEB_CATALOG_BUN=/path/to/bun',
    ].join('\n'),
  );
  process.exit(1);
}

if ((process.env['WEB_CATALOG_DEBUG'] ?? '') !== '') {
  console.error(`web-catalog: using bun from ${found.source}: ${found.path}`);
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
  console.error(`web-catalog: bun を起動できませんでした（${found.path}）: ${error.message}`);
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
