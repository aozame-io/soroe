/**
 * `mise run move -- <今の場所> <新しい場所> [<今の場所> <新しい場所> …]`: ファイルかフォルダを動かし、
 * それを指している所をリポジトリ中で書き直す（import、`#internal/...`、package.json の exports、設定、ドキュメント）。
 *
 * `--map <file.json>` なら、`{ "今の場所": "新しい場所" }` の表でまとめて動かす。`--dry` は、動かさずに数だけ出す。
 * 直せないもの（glob や、組み立てて作るパス）は、あとの `mise run fmt` と `mise run check` で見つける。
 */
import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { parseArgs } from 'node:util';

import { isRecord } from '../src/guards';
import { expandMoves, rewriteAll } from './move/rewrite';

/** 文字として読み、書き直すファイル */
const TEXT =
  /\.(?:[cm]?[jt]sx?|svelte|vue|astro|mdx?|json|jsonc|toml|ya?ml|css)$|(?:^|\/)\.[\w.-]+rc$/u;

const { values, positionals } = parseArgs({
  args: Bun.argv.slice(2),
  options: { map: { type: 'string' }, dry: { type: 'boolean', default: false } },
  allowPositionals: true,
});

const pairs: [string, string][] = [];
if (values.map !== undefined) {
  const table: unknown = await Bun.file(values.map).json();
  for (const [from, to] of Object.entries(isRecord(table) ? table : {})) {
    if (typeof to === 'string') pairs.push([from, to]);
  }
}
if (positionals.length % 2 !== 0 || pairs.length + positionals.length === 0) {
  console.error(
    '使い方: mise run move -- <今の場所> <新しい場所> [...]（または --map <file.json>）',
  );
  process.exit(1);
}
for (let i = 0; i < positionals.length; i += 2) {
  pairs.push([positionals[i] ?? '', positionals[i + 1] ?? '']);
}

const listed = await Bun.$`git ls-files -z`.quiet().text();
const tracked = new Set(listed.split('\0').filter((file) => file !== ''));
const moves = expandMoves(pairs, tracked);

const files = new Map<string, string>();
await Promise.all(
  [...tracked]
    .filter((file) => TEXT.test(file) && !file.startsWith('vendor/'))
    .map(async (file) => {
      const source = Bun.file(file);
      if (await source.exists()) files.set(file, await source.text());
    }),
);
const changed = rewriteAll(files, tracked, moves);

console.log(`動かす: ${String(moves.size)} ファイル、書き直す: ${String(changed.size)} ファイル`);
if (values.dry) process.exit(0);

for (const [from, to] of moves) {
  // oxlint-disable-next-line no-await-in-loop -- git の索引を 1 つずつ書き換える
  await mkdir(dirname(to), { recursive: true });
  // oxlint-disable-next-line no-await-in-loop -- 同上
  await Bun.$`git mv ${from} ${to}`.quiet();
}
await Promise.all([...changed].map(([file, text]) => Bun.write(moves.get(file) ?? file, text)));
console.log('終わり。続けて `mise run fmt` と `mise run check` を回す');
