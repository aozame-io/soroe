/** ショーケースの写しを置くフォルダを決める。撮影とデモを同時に動かしても、混ざらないようにする。 */
import { readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';

function isRunning(pid: number): boolean {
  try {
    // 0 は何も送らず、いるかどうかだけを確かめる
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

/**
 * `examples/.showcase-<用途>-<プロセスの番号>` のパス。`../apps/shared` と、リポジトリの node_modules が、
 * ショーケースと同じ書き方で届く。途中で止められて残った同じ用途の写しは、ここで消す（動いているものは残す）。
 */
export async function copyFolder(root: string, use: 'dev' | 'review'): Promise<string> {
  const examples = join(root, 'examples');
  const prefix = `.showcase-${use}-`;
  const names = await readdir(examples);
  await Promise.all(
    names
      .filter((name) => name.startsWith(prefix) && !isRunning(Number(name.slice(prefix.length))))
      .map((name) => rm(join(examples, name), { recursive: true, force: true })),
  );
  return join(examples, `${prefix}${String(process.pid)}`);
}
