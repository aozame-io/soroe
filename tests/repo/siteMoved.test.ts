/** 前の Soroe UI のページから送るページ（site/moved.ts）と、3 つの言語の目次 */
import { describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { englishPages, readSidebar } from '../../site/docs';
import { forwardMoved, movedPages, NAJIMU } from '../../site/moved';

const DOCS = join(import.meta.dir, '../../docs');
const SITE = 'https://example.com/soroe/';

describe('前のアドレスから送るページ', () => {
  const pages = movedPages(`${SITE}main/`);

  test.each([
    ['ui/index.html', NAJIMU],
    ['ja/ui/components/buttons.html', `${NAJIMU}ja/components/buttons`],
    ['zh/ui/components/index.html', `${NAJIMU}zh/components/`],
    ['ui/theming.html', `${NAJIMU}theming`],
    ['demo/ui/index.html', NAJIMU],
    // 図のエディターのガイドは、このサイトに残っている
    ['ja/ui/diagram.html', `${SITE}main/ja/diagram`],
  ])('%s', (file, to) => {
    expect(pages.get(file)).toBe(to);
  });

  test('ガイドが残っている版には触らず、無くなったチャンネルにだけ置く', async () => {
    const out = await mkdtemp(join(tmpdir(), 'soroe-moved-'));
    try {
      await Bun.write(join(out, 'ui/index.html'), 'v0.0.5');
      await Bun.write(join(out, 'main/index.html'), 'main');
      expect(await forwardMoved(out, ['', 'main/'], SITE)).toEqual(['main/']);
      const read = (page: string) => Bun.file(join(out, page)).text();
      expect(await read('ui/index.html')).toBe('v0.0.5');
      expect(await read('main/index.html')).toBe('main');
      expect(await Bun.file(join(out, 'ui/icons.html')).exists()).toBe(false);
      expect(await read('main/ja/ui/icons.html')).toContain(
        `location.replace("${NAJIMU}ja/icons" + location.search + location.hash)`,
      );
      expect(await read('main/ui/diagram-app.html')).toContain(`"${SITE}main/diagram-app"`);
    } finally {
      await rm(out, { recursive: true, force: true });
    }
  });
});

describe('目次', () => {
  test('3 つの言語の目次は、同じページを同じ順に並べ、どれもサイトに載る', async () => {
    const linksOf = async (code?: string): Promise<string[]> => {
      const sections = await readSidebar(DOCS, code);
      const base = code === undefined ? '/' : `/${code}/`;
      return sections.flatMap(({ items }) => items.map(({ link }) => link.slice(base.length)));
    };
    const english = await linksOf();
    const pages = new Set(await englishPages(DOCS));
    expect(english).toContain('diagram.md');
    expect(english.filter((link) => !pages.has(link))).toEqual([]);
    expect(await linksOf('ja')).toEqual(english);
    expect(await linksOf('zh')).toEqual(english);
  });
});
