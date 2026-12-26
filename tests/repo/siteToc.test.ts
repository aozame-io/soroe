/** サイトの目次（docs/README.md と訳）が、3 つの言語でそろっているか */
import { describe, expect, test } from 'bun:test';
import { join } from 'node:path';

import { englishPages, readSidebar } from '../../site/docs';

const DOCS = join(import.meta.dir, '../../docs');

describe('目次', () => {
  test('3 つの言語の目次は、同じページを同じ順に並べ、どれもサイトに載る', async () => {
    const linksOf = async (code?: string): Promise<string[]> => {
      const sections = await readSidebar(DOCS, code);
      const base = code === undefined ? '/' : `/${code}/`;
      return sections.flatMap(({ items }) => items.map(({ link }) => link.slice(base.length)));
    };
    const english = await linksOf();
    const pages = new Set(await englishPages(DOCS));
    expect(english.filter((link) => !pages.has(link))).toEqual([]);
    expect(await linksOf('ja')).toEqual(english);
    expect(await linksOf('zh')).toEqual(english);
  });
});
