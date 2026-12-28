/** 無くなったアドレスから送るページ（site/moved.ts）。前の Soroe UI のガイドと、出さなくなったプレリリースのチャンネル */
import { describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { channels, retiredChannels } from '../../site/channels';
import { NAJIMU, SITE } from '../../site/meta';
import { forwardMoved, forwardRetired, movedPages } from '../../site/moved';

/** `files` を置いた一時のサイトで試す */
async function inSite(
  files: readonly string[],
  run: (out: string, read: (page: string) => Promise<string>) => Promise<void>,
): Promise<void> {
  const out = await mkdtemp(join(tmpdir(), 'soroe-moved-'));
  try {
    await Promise.all(files.map((file) => Bun.write(join(out, file), `built ${file}`)));
    await run(out, (page) => Bun.file(join(out, page)).text());
  } finally {
    await rm(out, { recursive: true, force: true });
  }
}

const forwardTo = (to: string): string =>
  `location.replace("${to}" + location.search + location.hash)`;

describe('前の Soroe UI のガイドから送るページ', () => {
  const pages = movedPages();

  test.each([
    ['ui/index.html', NAJIMU],
    ['ja/ui/components/buttons.html', `${NAJIMU}ja/components/buttons`],
    ['zh/ui/components/index.html', `${NAJIMU}zh/components/`],
    ['ui/theming.html', `${NAJIMU}theming`],
    ['demo/ui/index.html', NAJIMU],
  ])('%s', (file, to) => {
    expect(pages.get(file)).toBe(to);
  });

  test('ガイドが残っている版には触らず、無くなったチャンネルにだけ置く', async () => {
    await inSite(['ui/index.html', 'main/index.html'], async (out, read) => {
      expect(await forwardMoved(out, ['', 'main/'])).toEqual(['main/']);
      expect(await read('ui/index.html')).toBe('built ui/index.html');
      expect(await read('main/index.html')).toBe('built main/index.html');
      expect(await Bun.file(join(out, 'ui/icons.html')).exists()).toBe(false);
      expect(await read('main/ja/ui/icons.html')).toContain(forwardTo(`${NAJIMU}ja/icons`));
    });
  });

  test('0.1.0 を出すと、直下にも置く', async () => {
    const plan = channels(['0.0.5', '0.1.0-alpha.10', '0.1.0']);
    await inSite(['index.html', 'main/index.html'], async (out, read) => {
      const paths = plan.map(({ path }) => path);
      expect(await forwardMoved(out, paths)).toEqual(['', 'main/']);
      expect(await read('ui/icons.html')).toContain(forwardTo(`${NAJIMU}icons`));
    });
  });
});

describe('出さなくなったプレリリースのチャンネル', () => {
  test.each([
    [['0.0.5', '0.1.0-alpha.10'], []],
    [['0.0.5', '0.1.0-alpha.10', '0.1.0'], ['alpha/']],
    [
      ['0.1.0-alpha.10', '0.1.0-rc.1', '0.1.0'],
      ['alpha/', 'rc/'],
    ],
    [['0.1.0-alpha.10', '0.1.0', '0.2.0-alpha.1'], []],
  ])('%j → %j', (versions, retired) => {
    expect(retiredChannels(versions)).toEqual(retired);
  });

  test('直下にある同じページへ送る。ほかのチャンネルのページと 404 は写さない', async () => {
    const files = [
      'index.html',
      'faq.html',
      'by-index.html',
      '404.html',
      'ja/api/index.html',
      'demo/react/index.html',
      'main/index.html',
    ];
    await inSite(files, async (out, read) => {
      await forwardRetired(out, ['alpha/'], ['', 'main/']);
      const placed = await Array.fromAsync(new Bun.Glob('**/*').scan({ cwd: join(out, 'alpha') }));
      expect(placed.toSorted()).toEqual([
        'by-index.html',
        'demo/react/index.html',
        'faq.html',
        'index.html',
        'ja/api/index.html',
      ]);
      expect(await read('alpha/index.html')).toContain(forwardTo(SITE));
      expect(await read('alpha/faq.html')).toContain(forwardTo(`${SITE}faq`));
      expect(await read('alpha/by-index.html')).toContain(forwardTo(`${SITE}by-index`));
      expect(await read('alpha/ja/api/index.html')).toContain(forwardTo(`${SITE}ja/api/`));
      expect(await read('index.html')).toBe('built index.html');
    });
  });
});
