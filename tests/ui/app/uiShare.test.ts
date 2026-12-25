/** What a page says about itself for its link (ShareTags) and the picture for it (ShareImage). */
import { afterEach, describe, expect, test } from 'bun:test';
import { join } from 'node:path';

import { setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { SHARE_ACCENTS, SHARE_COLORS } = await import('../../../packages/ui/jsx/shareColors');
const { fitText, linesOf } = await import('../../../packages/ui/jsx/shareText');

afterEach(clear);

const PAGE = { title: 'Coffee beans', url: 'https://shop.example/beans' };
const image = { src: '/beans.png', alt: 'A bag of beans', width: 1200, height: 630 };
/** What a site reads: the value of each name. */
const read = (info: Parameters<typeof ui.shareTags>[0]): Record<string, string> =>
  Object.fromEntries(
    ui
      .shareTags(info)
      .map(({ attributes: a }) => [
        a['property'] ?? a['name'] ?? a['rel'] ?? '',
        a['content'] ?? a['href'] ?? '',
      ]),
  );

describe('shareTags', () => {
  test('a title and an address are enough', () => {
    expect(read(PAGE)).toEqual({
      'og:title': 'Coffee beans',
      'og:type': 'website',
      'og:url': 'https://shop.example/beans',
      'twitter:card': 'summary',
    });
  });
  test('everything it can say, with what belongs to the picture after the picture', () => {
    const tags = ui.shareTags({
      ...PAGE,
      description: 'Two kinds.',
      image: { ...image, type: 'image/png' },
      siteName: 'Example Shop',
      locale: 'en-GB',
      type: 'article',
    });
    expect(tags.map(({ attributes: a }) => [a['property'] ?? a['name'], a['content']])).toEqual([
      ['og:title', 'Coffee beans'],
      ['og:type', 'article'],
      ['og:url', 'https://shop.example/beans'],
      ['og:description', 'Two kinds.'],
      ['og:site_name', 'Example Shop'],
      ['og:locale', 'en_GB'],
      ['og:image', 'https://shop.example/beans.png'],
      ['og:image:type', 'image/png'],
      ['og:image:width', '1200'],
      ['og:image:height', '630'],
      ['og:image:alt', 'A bag of beans'],
      ['twitter:card', 'summary_large_image'],
    ]);
  });
  test('the card on X follows the picture, unless the app says it', () => {
    expect(read({ ...PAGE, image, card: 'small' })['twitter:card']).toBe('summary');
    expect(read({ ...PAGE, card: 'large' })['twitter:card']).toBe('summary_large_image');
  });
  test.each([
    ['ja', 'ja_JP'],
    ['zh-Hans', 'zh_CN'],
    ['pt-BR', 'pt_BR'],
    ['es-419', undefined],
    ['not a language', undefined],
  ])('the language %s is %s in Open Graph', (locale, value) => {
    expect(read({ ...PAGE, locale })['og:locale']).toBe(value as string);
  });
  test('an oEmbed answer is a link with the title of the page', () => {
    const last = ui.shareTags({ ...PAGE, embed: '/oembed?id=1' }).at(-1);
    expect(last).toEqual({
      tag: 'link',
      attributes: {
        rel: 'alternate',
        type: 'application/json+oembed',
        href: 'https://shop.example/oembed?id=1',
        title: 'Coffee beans',
      },
    });
  });
  test('an address that no site could read is an error, not a card that never shows', () => {
    expect(() => ui.shareTags({ ...PAGE, url: '/beans' })).toThrow('url has to be');
    expect(() => ui.shareTags({ ...PAGE, image: { src: 'data:image/png,x', alt: '' } })).toThrow(
      'image.src has to be',
    );
    expect(() => ui.shareTags({ ...PAGE, embed: 'file:///x' })).toThrow('embed has to be');
  });
  test('the component and the text say the same', () => {
    const info = { ...PAGE, title: 'Beans & "more" <b>', image, embed: '/oembed' };
    draw(ui.ShareTags, info);
    const drawn = all('meta, link').map((el) =>
      Object.fromEntries([...el.attributes].map(({ name, value }) => [name, value])),
    );
    expect(drawn).toEqual(
      ui.shareTags(info).map(({ attributes }) => attributes as Record<string, string>),
    );
    expect(ui.shareTagsHtml(info).split('\n')[0]).toBe(
      '<meta property="og:title" content="Beans &amp; &quot;more&quot; &lt;b>">',
    );
  });
});

describe('shareMarkdown', () => {
  test('the picture and the title, both linked to the page', () => {
    expect(ui.shareMarkdown({ ...PAGE, image })).toBe(
      '[![A bag of beans](https://shop.example/beans.png)](https://shop.example/beans)\n\n' +
        '[**Coffee beans**](https://shop.example/beans)',
    );
  });
  test('signs of Markdown in the title and in the address do nothing', () => {
    const text = ui.shareMarkdown({ title: 'a](x)\n*b*', url: 'https://shop.example/a(b)?q= c' });
    expect(text).toBe(String.raw`[**a\]\(x\) \*b\***](https://shop.example/a%28b%29?q=%20c)`);
  });
});

describe('the size of the words in the picture', () => {
  const steps = [
    { size: 80, lines: 1 },
    { size: 40, lines: 2 },
  ] as const;
  test('short words are large, longer ones small, and what is too long is cut', () => {
    expect(fitText('Coffee', 400, [...steps])).toEqual({ text: 'Coffee', size: 80 });
    expect(fitText('Coffee beans from us', 400, [...steps]).size).toBe(40);
    const cut = fitText('Coffee beans from us '.repeat(9), 400, [...steps]);
    expect(cut.size).toBe(40);
    expect(cut.text).toEndWith('…');
    expect(linesOf(cut.text, 10)).toBe(2);
  });
  test('Japanese breaks anywhere, but no line begins with 。', () => {
    expect(linesOf('あいうえお', 5)).toBe(1);
    expect(linesOf('あいうえお。', 5)).toBe(2);
    expect(linesOf('あいうえおかきくけこ', 5)).toBe(2);
    expect(linesOf('コーヒー', 3)).toBe(2);
    expect(linesOf('あ「いう」', 2)).toBe(3);
  });
  test('a word that is longer than a line goes on in the next one', () => {
    expect(linesOf('o'.repeat(20), 5)).toBe(3);
  });
});

describe('ShareImage', () => {
  const styles = (): CSSStyleDeclaration[] => [one('div'), ...all('div div')].map((el) => el.style);
  test('says the title, the description and the site in reading order', () => {
    draw(ui.ShareImage, {
      title: 'Coffee beans',
      description: 'Two kinds.',
      siteName: 'Example Shop',
      logo: 'E',
    });
    expect(one('div').textContent).toBe('Coffee beansTwo kinds.EExample Shop');
    expect(all('img')).toEqual([]);
  });
  test('without the rest there is only the title, and a picture says nothing to screen readers', () => {
    draw(ui.ShareImage, {
      title: 'Coffee beans',
      picture: 'data:image/png,x',
      theme: 'dark' as const,
    });
    expect(one('div').textContent).toBe('Coffee beans');
    expect(one('img').getAttribute('alt')).toBe('');
  });
  test('draws only with what a program without a browser knows', () => {
    draw(ui.ShareImage, { title: 'A', description: 'B', siteName: 'C', logo: 'D', picture: 'x' });
    expect(all('[class]')).toEqual([]);
    [one('div'), ...all('div div')].forEach((el) => {
      // satori: "Expected <div> to have explicit display if it has more than one child node"
      expect(el.style.display).not.toBe('');
      expect(el.getAttribute('style')).not.toMatch(/var\(|calc\(|grid|color-mix/u);
    });
    expect(styles().length).toBeGreaterThan(6);
  });
  test('the colors are those of the tokens', async () => {
    const text = async (name: string): Promise<string> =>
      Bun.file(join(import.meta.dir, '../../../packages/ui/src/tokens', `${name}.css`)).text();
    const base = await text('base');
    const [, light = '', dark = ''] =
      /\[data-soroe-theme="light"\],(?<light>[\s\S]*?)\n\}\s*\[data-soroe-theme="dark"\] \{(?<dark>[\s\S]*?)\n\}/u.exec(
        await text('purpose'),
      ) ?? [];
    const token = (css: string, name: string): string | undefined => {
      const raw = new RegExp(`--soroe-${name}: var\\((?<raw>[\\w-]+)\\)`, 'u').exec(css)?.[1];
      return new RegExp(`${raw ?? 'none'}: (?<value>#\\w+);`, 'u').exec(base)?.[1];
    };
    (
      [
        [light, 'light'],
        [dark, 'dark'],
      ] as const
    ).forEach(([css, theme]) => {
      const { muted, ...same } = SHARE_COLORS[theme];
      expect(token(css, 'text-muted')).toBe(muted);
      expect(token(css, 'accent')).toBe(SHARE_ACCENTS[theme]);
      Object.entries(same).forEach(([name, value]) => {
        expect(token(css, name)).toBe(value);
      });
    });
  });
});
