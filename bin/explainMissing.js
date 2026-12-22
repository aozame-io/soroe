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
 * @param {unknown} [fetchError] 取ってこようとして失敗したときの理由（./fetchBun.js が投げたもの）
 * @returns {string}
 */
export function explainMissing(probe, { from, minVersion }, fetchError) {
  const lines = [`soroe: could not find Bun ${minVersion} or later.`, ''];
  const target = `${probe.platform}-${probe.arch}${probe.platform === 'linux' && probe.isMusl() ? '-musl' : ''}`;
  const packages = platformPackages(probe.platform, probe.arch, probe.isMusl());

  const onPath = probe.which('bun');
  const pathVersion = onPath === undefined ? undefined : probe.versionOf(onPath);
  if (onPath !== undefined && pathVersion !== undefined) {
    lines.push(
      `- The bun on your PATH (${onPath}) is ${pathVersion}, older than ${minVersion}.`,
      '    Update it with: bun upgrade',
      '',
    );
  }

  if (packages.length === 0) {
    lines.push(
      `- Bun is not available for this platform (${target}).`,
      '    It runs on macOS, Linux, Windows and FreeBSD, on x64 and arm64.',
      '',
    );
  } else {
    const bunPkg = probe.resolve(from, 'bun/package.json');
    const linked = bunPkg === undefined ? undefined : join(dirname(bunPkg), 'bin', 'bun.exe');
    if (linked !== undefined && (probe.sizeOf(linked) ?? 0) <= STUB_MAX_BYTES) {
      lines.push(
        '- The bun package is installed, but its postinstall script was blocked (pnpm does so by default, as does --ignore-scripts).',
        '    With pnpm, allow it to run:',
        '      pnpm approve-builds              (choose bun in the list)',
        '      pnpm install --allow-build=bun   (allow it once)',
        '    With npm or yarn, install again without --ignore-scripts.',
        '',
      );
    }
    const reason =
      fetchError instanceof Error
        ? fetchError.message
        : typeof fetchError === 'string'
          ? fetchError
          : '';
    lines.push(
      '- Downloading Bun failed (it comes from the npm registry, through npm pack).',
      ...(reason === '' ? [] : reason.split('\n').map((l) => `    ${l}`)),
      '    Where there is no network access, such as some CI, provide it in one of these ways:',
      `      as a dependency: npm i -D ${packages[0] ?? ''}@${minVersion} (the package for this OS and CPU)`,
      '      from a cache: set SOROE_CACHE_DIR to a directory that already holds the download',
      '',
    );
  }

  lines.push(
    '- Or install Bun yourself and put it on your PATH: https://bun.com/docs/installation',
    '    To use a Bun somewhere else, set SOROE_BUN=/path/to/bun',
  );
  return lines.join('\n');
}
