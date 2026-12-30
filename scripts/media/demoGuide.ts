/**
 * ガイドに載せるデモの動画を、3 つの言語で撮り直す（`mise run docs:demo`）。引数は scripts/media/demo.ts の章か人の名前。
 *
 * 同時に撮ると、マウスの動きと読み上げがずれるので、1 言語ずつ撮る。
 */
import { LOCALES } from './screenshots/ui';

const chapters = process.argv.slice(2);
// oxlint-disable-next-line no-restricted-syntax -- 1 言語ずつ順に撮る。同時だと動きが遅れる
for (const locale of Object.keys(LOCALES)) {
  const args = ['--guide', '--locale', locale, ...chapters];
  // oxlint-disable-next-line no-await-in-loop -- 同上
  const { exitCode } = await Bun.$`bun ${import.meta.dir}/demo.ts ${args}`.nothrow();
  // 1 章でつまずいても、残りの言語は撮る
  if (exitCode !== 0) process.exitCode = exitCode;
}
