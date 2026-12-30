/** @najimu/docs でガイドを作り、部品が出す画像と動画、日本語の書体を足す。scripts/guide.ts が呼ぶ */
import { cp } from 'node:fs/promises';
import { join } from 'node:path';

import { buildDocs, type BuiltSite } from '@najimu/docs';

import docs from '../docs.config';
import { writeJapaneseFont } from '../japaneseFont';
import { LOCALES } from '../locales';
import { aboutVideo, CARDS_DIR, SHOTS } from './images';

export async function buildGuide(root: string): Promise<BuiltSite> {
  const built = await buildDocs(docs, { root });
  const { out } = built;
  const shown = [...Object.values(SHOTS), ...['', ...Object.keys(LOCALES)].map(aboutVideo)];
  await Promise.all([
    writeJapaneseFont(root, out),
    cp(join(root, 'site/gallery'), join(out, CARDS_DIR), { recursive: true }),
    ...shown.map((path) => Bun.write(join(out, path), Bun.file(join(root, 'docs', path)))),
  ]);
  return built;
}
