/** 前の Soroe UI のページの引っ越し先（site/moved.ts）と、3 つの言語の目次 */
import { describe, expect, test } from 'bun:test';
import { join } from 'node:path';

import { englishPages, readSidebar } from '../../site/docs';
import { movedTo, NAJIMU } from '../../site/moved';

const DOCS = join(import.meta.dir, '../../docs');
const SITE = 'https://example.com/soroe/';

describe('movedTo', () => {
  test.each([
    ['/ui/', NAJIMU],
    ['/ui', NAJIMU],
    ['/ja/ui/components/buttons', `${NAJIMU}ja/components/buttons`],
    ['/alpha/zh/ui/icons.html', `${NAJIMU}zh/icons.html`],
    ['/main/ui/theming', `${NAJIMU}theming`],
    ['/demo/ui/', NAJIMU],
    ['/alpha/demo/ui/iframe.html', NAJIMU],
  ])('Najimu にあるページ: %s', (path, to) => {
    expect(movedTo(path, SITE)).toBe(to);
  });

  test('図のエディターのページは、このサイトの main にある', () => {
    expect(movedTo('/ja/ui/diagram.html', SITE)).toBe(`${SITE}main/ja/diagram.html`);
    expect(movedTo('/ui/diagram-app', SITE)).toBe(`${SITE}main/diagram-app`);
  });

  test.each(['/', '/faq', '/ja/guide/ui/x', '/uikit', '/demo/react/'])(
    '引っ越していないページは送らない: %s',
    (path) => {
      expect(movedTo(path, SITE)).toBeUndefined();
    },
  );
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
