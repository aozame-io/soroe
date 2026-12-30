/** ドキュメントサイト（site/）の目次・訳・チャンネル・書体。サイト全体のビルドは `mise run site:build`（CI の check） */
import { describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { channelEnv, channels } from '../../site/channels';
import { sidebarFromReadme } from '../../site/docs';
import { OPEN_SOURCE, SAMPLES, THEMED } from '../../site/gallery';
import {
  codePoints,
  linkJapaneseFont,
  pieces,
  unicodeRange,
  writeJapaneseFont,
} from '../../site/japaneseFont';
import { translationOf } from '../../site/locales';
import { DEMOS, FONT_CSS, REST_CSS, SITE } from '../../site/meta';
import { isCurrent, stamp } from '../../site/translations';
import { HELP } from '../../src/server/cli/cliOptions';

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
});

test('CLI のヘルプは、サイトの llms.txt を案内する', () => {
  expect(HELP).toContain(`${SITE}llms.txt`);
});

describe('channels', () => {
  const paths = (versions: string[]) =>
    channels(versions).map(({ path, version }) => `/${path} ${version ?? 'main'}`);

  test('版が無ければ、直下も main', () => {
    expect(paths([])).toEqual(['/ main', '/main/ main']);
  });

  test('正式版が出るまでは、一番新しいプレリリースが直下に出る', () => {
    expect(paths(['0.1.0-alpha.9', '0.1.0-alpha.10', '0.1.0-beta.0'])).toEqual([
      '/ 0.1.0-beta.0',
      '/alpha/ 0.1.0-alpha.10',
      '/beta/ 0.1.0-beta.0',
      '/main/ main',
    ]);
  });

  test('正式版が出たら直下は正式版だけを追い、それより古いプレリリースは消える', () => {
    expect(paths(['0.1.0-alpha.2', '0.1.0-rc.0', '0.1.0', '0.2.0-alpha.0', 'x.y'])).toEqual([
      '/ 0.1.0',
      '/alpha/ 0.2.0-alpha.0',
      '/main/ main',
    ]);
  });

  test('正式版より新しいプレリリースが出ていれば、直下は正式版、チャンネルはプレリリース', () => {
    expect(paths(['0.0.2', '0.1.0-alpha.3', '0.0.3'])).toEqual([
      '/ 0.0.3',
      '/alpha/ 0.1.0-alpha.3',
      '/main/ main',
    ]);
  });
});

describe('channelEnv', () => {
  const at = (versions: string[], path: string): Record<string, string> => {
    const all = channels(versions);
    const channel = all.find((c) => c.path === path);
    if (channel === undefined) throw new Error(`no channel: ${path}`);
    return channelEnv(channel, all);
  };
  const entry = (text: string, path = '') => ({
    text,
    link: `https://aozame-io.github.io/soroe/${path}`,
    target: '_self',
  });

  test('置く所と版を渡し、切り替えに全チャンネルを並べる', () => {
    expect(at(['0.1.0', '0.2.0-alpha.0'], 'alpha/')).toEqual({
      SITE_PATH: 'alpha/',
      SITE_VERSION: '0.2.0-alpha.0',
      SITE_MENU: JSON.stringify([
        entry('v0.1.0'),
        entry('v0.2.0-alpha.0', 'alpha/'),
        entry('main (unreleased)', 'main/'),
      ]),
    });
  });

  test('main の版は空にし、直下と同じ版のチャンネルは切り替えに並べない', () => {
    expect(at(['0.1.0-alpha.2'], 'main/')).toEqual({
      SITE_PATH: 'main/',
      SITE_VERSION: '',
      SITE_MENU: JSON.stringify([entry('v0.1.0-alpha.2'), entry('main (unreleased)', 'main/')]),
    });
  });
});

describe('ギャラリー', () => {
  test('カードごとに画面写真があり、見本はサイトに載せるカタログから選んでいる', async () => {
    const ids = [...OPEN_SOURCE, ...SAMPLES, ...THEMED].map(({ id }) => id);
    const images = await Array.fromAsync(new Bun.Glob('*.jpg').scan('site/gallery'));
    expect(images.toSorted()).toEqual(ids.map((id) => `${id}.jpg`).toSorted());
    expect([...SAMPLES, ...THEMED].filter(({ id }) => !(id in DEMOS))).toEqual([]);
  });
});

describe('日本語の書体（site/japaneseFont.ts）', () => {
  test('unicode-range を字に開いて、同じ範囲に戻せる', () => {
    expect(codePoints('U+3042-3044, U+4e00')).toEqual([0x30_42, 0x30_43, 0x30_44, 0x4e_00]);
    expect(unicodeRange([0x30_42, 0x30_43, 0x30_44, 0x4e_00])).toBe('U+3042-3044,U+4e00');
  });

  test('サイトに出てくる字も、出てこない字も、どちらかの CSS が受け持つ', async () => {
    const root = await mkdtemp(join(tmpdir(), 'soroe-font-'));
    await Bun.write(join(root, 'docs/ja/page.md'), '# 日本語\n');
    const dist = join(root, 'dist');
    await writeJapaneseFont(root, dist);
    const covered = async (file: string): Promise<Set<number>> =>
      new Set(pieces(await Bun.file(join(dist, file)).text()).flatMap((p) => codePoints(p.range)));
    const used = await covered(FONT_CSS);
    const rest = await covered(REST_CSS);
    expect([...used].map((c) => String.fromCodePoint(c)).toSorted()).toEqual(['日', '本', '語']);
    // 例のカタログの入力欄に打たれるかもしれない字
    ['あ', 'ア', '鬱', '髙', '鰯'].forEach((char) => {
      expect(rest.has(char.codePointAt(0) ?? 0)).toBeTrue();
    });
    expect(used.isDisjointFrom(rest)).toBeTrue();
    const files = pieces(await Bun.file(join(dist, REST_CSS)).text()).map((p) => p.file);
    const there = await Promise.all(
      files.map((file) => Bun.file(join(dist, 'fonts', file.replaceAll('"', ''))).exists()),
    );
    expect(there).toEqual(files.map(() => true));
    await rm(root, { recursive: true });
  });

  test('例のカタログの 2 つのページは、両方の CSS を読む', async () => {
    const catalog = await mkdtemp(join(tmpdir(), 'soroe-font-'));
    const pages = ['index.html', 'iframe.html'].map((page) => Bun.file(join(catalog, page)));
    await Promise.all(pages.map((page) => page.write('<head></head>')));
    await linkJapaneseFont(catalog, '/soroe/');
    const link = (file: string): string => `<link rel="stylesheet" href="/soroe/${file}">\n`;
    const html = `<head>${link(FONT_CSS)}${link(REST_CSS)}</head>`;
    expect(await Promise.all(pages.map((page) => page.text()))).toEqual([html, html]);
    await rm(catalog, { recursive: true });
  });
});
