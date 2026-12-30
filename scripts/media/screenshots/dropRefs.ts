/** ショーケースの写しから、隣のカタログ（refs）を外す。 */
import { join } from 'node:path';

/** 写しだけを立てると隣のカタログは無く、サイドバーに「読み込めませんでした」と出る。`dir` の設定から外しておく */
export async function dropRefs(dir: string): Promise<void> {
  const config = Bun.file(join(dir, 'soroe.config.ts'));
  const withRefs = await config.text();
  const withoutRefs = withRefs.replace(/\n {2}refs: \{\n(?: {4}.*\n)+ {2}\},\n/u, '\n');
  if (withoutRefs === withRefs) {
    throw new Error(
      'examples/showcase/soroe.config.ts の refs の書き方が変わった。scripts/media/screenshots/dropRefs.ts も直す',
    );
  }
  await config.write(withoutRefs);
}
