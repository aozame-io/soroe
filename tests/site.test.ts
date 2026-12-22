/** ドキュメントサイト（site/）が docs/ をどう読み替えるか。サイト全体のビルドは `mise run site:build`（CI の check） */
import { describe, expect, test } from 'bun:test';

import { sidebarFromReadme, siteHref } from '../site/docs';

describe('sidebarFromReadme', () => {
  test('見出しごとにリンクを拾い、サイトに載せないページと外のリンクは落とす', () => {
    const readme = [
      '# Docs',
      '[Not listed](./x.md)',
      '## Start',
      '- [Frameworks](./start/index.md): [React](./start/react.md),',
      '  [hono/jsx](./start/hono.md), [site](https://example.com)',
      '## For contributors',
      '- [PLAN.md](./PLAN.md)',
    ].join('\n');
    expect(sidebarFromReadme(readme)).toEqual([
      {
        text: 'Start',
        collapsed: false,
        items: [
          { text: 'Frameworks', link: '/start/index.md' },
          { text: 'React', link: '/start/react.md' },
          { text: 'Hono/jsx', link: '/start/hono.md' },
        ],
      },
    ]);
  });
});

describe('siteHref', () => {
  test.each([
    ['faq.md', './api/cli.md#flags'],
    ['faq.md', '#install'],
    ['faq.md', 'https://bun.sh'],
    ['faq.md', '/api/'],
  ])('サイトの中と外のサイトへのリンクは触らない: %s → %s', (page, href) => {
    expect(siteHref(page, href)).toBeUndefined();
  });

  test.each([
    [
      'faq.md',
      '../README.md#speed',
      'https://github.com/aozame-io/soroe/blob/main/README.md#speed',
    ],
    [
      'get-started/frameworks/nuxt.md',
      '../../../examples/nuxt',
      'https://github.com/aozame-io/soroe/blob/main/examples/nuxt',
    ],
    ['faq.md', './PLAN.md', 'https://github.com/aozame-io/soroe/blob/main/docs/PLAN.md'],
    ['examples.md', 'https://aozame-io.github.io/soroe/demo/vue/', '/demo/vue/'],
  ])('%s の %s は %s へ', (page, href, to) => {
    expect(siteHref(page, href)).toBe(to);
  });
});
