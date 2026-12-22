/** ドキュメントサイト（site/）が docs/ をどう読み替えるか。サイト全体のビルドは `mise run site:build`（CI の check） */
import { describe, expect, test } from 'bun:test';

import { deadAnchors, joinCjkLines, sidebarFromReadme, siteHref, slugify } from '../site/docs';
import { translationOf } from '../site/locales';
import { isCurrent, stamp } from '../site/translations';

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

  test('訳の目次は、その言語のページへつなぐ', () => {
    const readme =
      '## はじめに\n- [インストール](./get-started/install.md)\n- [訳の決まり](./README.md)';
    expect(sidebarFromReadme(readme, 'ja')).toEqual([
      {
        text: 'はじめに',
        collapsed: false,
        items: [{ text: 'インストール', link: '/ja/get-started/install.md' }],
      },
    ]);
  });
});

describe('訳のページ', () => {
  test('言語のフォルダのページだけが訳', () => {
    expect(translationOf('ja/api/cli.md')).toEqual({ code: 'ja', source: 'api/cli.md' });
    expect(translationOf('api/cli.md')).toBeUndefined();
    expect(translationOf('faq.md')).toBeUndefined();
  });

  test('印は、原文が変わると合わなくなり、付け直すと入れ替わる', () => {
    const stamped = stamp('# FAQ\n', '# よくある質問\n');
    expect(isCurrent('# FAQ\n', stamped)).toBe(true);
    expect(isCurrent('# FAQ!\n', stamped)).toBe(false);
    expect(isCurrent('# FAQ\n', '# よくある質問\n')).toBe(false);
    const again = stamp('# FAQ!\n', stamped);
    expect(isCurrent('# FAQ!\n', again)).toBe(true);
    expect(again.match(/translated from/gu)).toHaveLength(1);
  });

  test.each([
    ['日本語の', '続き', '日本語の続き'],
    ['文が終わる。', 'CSF', '文が終わる。CSF'],
    ['日本語の', 'args', '日本語の\nargs'],
    ['two', 'words', 'two\nwords'],
  ])('折り返しは、日本語・中国語の字のあいだと全角の約物の隣だけ消す: %s / %s', (a, b, joined) => {
    const tokens = [
      { type: 'text', content: a },
      { type: 'strong_close', content: '' },
      { type: 'softbreak', content: '' },
      { type: 'text', content: b },
    ];
    joinCjkLines(tokens);
    expect(
      tokens.map(({ type, content }) => (type === 'softbreak' ? '\n' : content)).join(''),
    ).toBe(joined);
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

describe('見出しへのリンク', () => {
  test.each([
    ["Your project's Nuxt", 'your-projects-nuxt'],
    ['next.config', 'nextconfig'],
    ['Bundler plugins (bunfig.toml)', 'bundler-plugins-bunfigtoml'],
    ['Vue, Svelte and MDX: the compile cache', 'vue-svelte-and-mdx-the-compile-cache'],
    ['A & B', 'a--b'],
  ])('id は GitHub と同じ: %s → %s', (heading, id) => {
    expect(slugify(heading)).toBe(id);
  });

  test('行き先の見出しが無いリンクだけを挙げる', () => {
    const pages = new Map([
      [
        'faq.html',
        '<h2 id="a"><a href="#a"></a><a href="./api/cli#b"></a><a href="/soroe/api/#c"></a><a href="./api/cli.html#x"></a><a href="https://bun.sh/#y"></a>',
      ],
      ['api/cli.html', '<h2 id="b"><a href="../faq#z"></a>'],
      ['api/index.html', '<h2 id="c">'],
    ]);
    expect(deadAnchors(pages)).toEqual([
      'faq.html の ./api/cli.html#x の行き先が無い',
      'api/cli.html の ../faq#z の行き先が無い',
    ]);
  });
});
