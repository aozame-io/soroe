/** 設定ファイルを書き換えた直後に読み直しても、書き換えたあとの中身が読める（同じミリ秒のうちでも）。 */
import { expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { loadConfig } from '../../src/server/config/config';

/** 書いてすぐ読む、を順に `times` 回。読めた port を返す。 */
async function rewritten(dir: string, times: number, read: number[] = []): Promise<number[]> {
  if (read.length === times) return read;
  const port = 7000 + read.length;
  await Bun.write(
    join(dir, 'soroe.config.ts'),
    `export default { renderer: 'vanilla', port: ${String(port)} };\n`,
  );
  const config = await loadConfig(dir);
  return rewritten(dir, times, [...read, config.port]);
}

test('a config that is rewritten is read again, however soon after the last read', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-config-reload-'));
  try {
    // 200 回続けて書いて読めば、同じミリ秒のうちの読み直しが何度も入る
    expect(await rewritten(dir, 200)).toEqual(Array.from({ length: 200 }, (_, i) => 7000 + i));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
