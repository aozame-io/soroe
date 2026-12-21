// @ts-check
/**
 * bun が見つからなかったときの案内（bin/cli.js が標準エラーに出す）。探す処理は ./findBun.js。
 */
import { dirname, join } from 'node:path';

import { platformPackages, STUB_MAX_BYTES } from './findBun.js';

/** @typedef {import('./findBun.js').Probe} Probe */

/**
 * bun が見つからなかったとき、何が起きていそうかと直し方を書いた文を作る（bin/cli.js が標準エラーに出す）。
 * 当てはまる原因だけを並べ、どの場合も最後に「自分で bun を入れる」逃げ道を書く。
 *
 * @param {Probe} probe
 * @param {{ from: string, minVersion: string }} options
 * @returns {string}
 */
export function explainMissing(probe, { from, minVersion }) {
  const lines = [`web-catalog: bun ${minVersion} 以上が見つかりませんでした。`, ''];
  const target = `${probe.platform}-${probe.arch}${probe.platform === 'linux' && probe.isMusl() ? '-musl' : ''}`;
  const packages = platformPackages(probe.platform, probe.arch, probe.isMusl());

  const onPath = probe.which('bun');
  const pathVersion = onPath === undefined ? undefined : probe.versionOf(onPath);
  if (onPath !== undefined && pathVersion !== undefined) {
    lines.push(
      `■ PATH の bun（${onPath}）は ${pathVersion} で、${minVersion} より古いので使いません。`,
      '    bun upgrade で上げてください。',
      '',
    );
  }

  if (packages.length === 0) {
    lines.push(
      `■ この環境（${target}）向けの bun の配布はありません。`,
      '    bun が動く環境（macOS・Linux・Windows・FreeBSD の x64 / arm64）で使ってください。',
      '',
    );
  } else {
    const bunPkg = probe.resolve(from, 'bun/package.json');
    const linked = bunPkg === undefined ? undefined : join(dirname(bunPkg), 'bin', 'bun.exe');
    if (linked !== undefined && (probe.sizeOf(linked) ?? 0) <= STUB_MAX_BYTES) {
      lines.push(
        '■ bun パッケージは入っていますが、その postinstall が止められています（pnpm の既定・--ignore-scripts）。',
        '    pnpm なら bun のビルドを許可して入れ直してください:',
        '      pnpm approve-builds            （対話で bun を選ぶ）',
        '      pnpm install --allow-build=bun （1 回だけ許可する）',
        '    npm / yarn なら --ignore-scripts を付けずに入れ直してください。',
        '',
      );
    }
    lines.push(
      `■ 依存の ${packages[0] ?? ''}（optionalDependencies）が入っていません。`,
      '    optional な依存を省く指定を外して入れ直してください:',
      '      npm:  --omit=optional / --no-optional を付けない（.npmrc の omit=optional も）',
      '      pnpm: --no-optional を付けない',
      '      yarn: --ignore-optional を付けない（yarn 2 以降は supportedArchitectures にこの OS・CPU を含める）',
      '    別の OS で作ったロックファイルから入れると、この OS 用が抜けることがあります。',
      '    ロックファイルを作り直すか、手元でもう一度 install してください。',
      '',
    );
  }

  lines.push(
    '■ 自分で bun を入れて PATH に置いても動きます: https://bun.com/docs/installation',
    '    bun の場所を直接指定するなら WEB_CATALOG_BUN=/path/to/bun',
  );
  return lines.join('\n');
}
