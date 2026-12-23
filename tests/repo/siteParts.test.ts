/** ドキュメントサイトの、Soroe と Soroe UI の分け方（site/parts.ts、site/forward.ts） */
import { describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { channelEnv, channels, currentChannel, uiMenu } from '../../site/channels';
import { readSidebar, sidebarFromReadme } from '../../site/docs';
import { forwardUi } from '../../site/forward';
import { SITE } from '../../site/meta';
import { partOf } from '../../site/parts';

const DOCS = join(import.meta.dir, '../../docs');

describe('Soroe と Soroe UI を分ける', () => {
  test('Soroe UI の目次は、ui/ のページへつなぐ', () => {
    const readme = '## 部品\n- [ボタン](./components/buttons.md)\n- [目次](./README.md)';
    expect(sidebarFromReadme(readme, 'ja', 'ui/')).toEqual([
      {
        text: '部品',
        collapsed: false,
        items: [{ text: 'ボタン', link: '/ja/ui/components/buttons.md' }],
      },
    ]);
  });

  test.each([undefined, 'ja', 'zh'])(
    'どちらのサイドバーにも、相手のページは無い: %s',
    async (code) => {
      const links = async (part: '' | 'ui/') => {
        const sections = await readSidebar(DOCS, part, code);
        return sections.flatMap(({ items }) => items.map(({ link }) => partOf(link.slice(1))));
      };
      expect(new Set(await links(''))).toEqual(new Set(['']));
      expect(new Set(await links('ui/'))).toEqual(new Set(['ui/']));
    },
  );

  test('版の切り替えは、Soroe UI のある版の Soroe UI を開く', () => {
    const all = channels(['0.0.3', '0.1.0-alpha.4']);
    const { menu } = currentChannel(channelEnv({ path: 'main/', version: undefined }, all));
    expect(uiMenu(menu).map(({ text, link }) => [text, link])).toEqual([
      ['v0.1.0-alpha.4', `${SITE}alpha/ui/`],
      ['main (unreleased)', `${SITE}main/ui/`],
    ]);
  });

  test('直下の版に Soroe UI が無いあいだは、ある版へ送る', async () => {
    const out = await mkdtemp(join(tmpdir(), 'soroe-forward-'));
    try {
      const pages = [
        'ui/index',
        'ui/icons',
        'ja/ui/icons',
        'demo/ui/index',
        'demo/ui/iframe',
        'faq',
      ];
      await Promise.all(pages.map((page) => Bun.write(join(out, `alpha/${page}.html`), 'page')));
      await Bun.write(join(out, 'index.html'), 'home');
      expect(await forwardUi(out, ['alpha/', 'main/'], SITE)).toEqual([
        'demo/ui/index.html',
        'ja/ui/icons.html',
        'ui/icons.html',
        'ui/index.html',
      ]);
      const read = (page: string) => Bun.file(join(out, page)).text();
      expect(await read('ja/ui/icons.html')).toContain(`"${SITE}alpha/ja/ui/icons"`);
      expect(await read('ui/index.html')).toContain(`"${SITE}alpha/ui/"`);
      // もうあれば、触らない
      expect(await forwardUi(out, ['alpha/'], SITE)).toEqual([]);
    } finally {
      await rm(out, { recursive: true, force: true });
    }
  });
});
