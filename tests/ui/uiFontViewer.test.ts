/** The font viewer: what it shows, what it says when it cannot, and what it leaves on the page. */
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';
import { join } from 'node:path';

import type { FontViewerProps } from '../../packages/ui/jsx/index';
import { flush, setupDom, waitFor } from '../dom';
import { all, clear, draw, named, one } from '../stage';
import { cmapOf, fontOf, FONTS, format12, WOFF2 } from './fontBytes';

setupDom();
const ui = await import('../../packages/ui/jsx/index');

const GEIST = await Bun.file(join(FONTS, 'geist.woff')).bytes();
const PACKED = await Bun.file(WOFF2).bytes();
/** 600 Chinese characters: three pages. */
const LONG = fontOf({ cmap: cmapOf(format12([0x41, 0x41, 1], [0x4e_00, 0x50_57, 2])) });
const onPage = new Set<string>();
let refuses = false;
const realFetch = globalThis.fetch;

beforeEach(() => {
  onPage.clear();
  refuses = false;
  class FakeFace {
    readonly family: string;
    constructor(family: string) {
      this.family = family;
    }
    load(): Promise<this> {
      return refuses ? Promise.reject(new SyntaxError('not drawn')) : Promise.resolve(this);
    }
  }
  Object.defineProperty(globalThis, 'FontFace', { value: FakeFace, configurable: true });
  Object.defineProperty(document, 'fonts', {
    configurable: true,
    value: {
      add: ({ family }: FakeFace) => onPage.add(family),
      delete: ({ family }: FakeFace) => onPage.delete(family),
    },
  });
});
afterEach(async () => {
  clear();
  globalThis.fetch = realFetch;
  await flush();
});

const answer = (make: () => Response) => {
  const asked = mock(async () => make());
  globalThis.fetch = Object.assign(asked, { preconnect: () => undefined });
  return asked;
};
async function show(props: FontViewerProps): Promise<void> {
  draw(ui.FontViewer, props);
  await waitFor(() => all('[role="tab"], svg + [role="status"]').length > 0);
}
async function open(tab: string): Promise<void> {
  all('[role="tab"]')
    .find((el) => el.textContent === tab)
    ?.click();
  await flush();
}
async function put(selector: string, value: string, type: string): Promise<void> {
  const field = one(selector) as HTMLInputElement;
  field.value = value;
  field.dispatchEvent(new Event(type, { bubbles: true }));
  await flush();
}
const cells = (): HTMLElement[] => all('.soroe-cell');

describe('the sample', () => {
  test('is drawn with the font, under a name of its own', async () => {
    const onLoad = mock((_font: { family?: string | undefined }) => undefined);
    await show({ src: GEIST, onLoad });
    const [family] = onPage;
    expect(family).toStartWith('soroe-font-');
    expect(one('section').getAttribute('aria-label')).toBe('Geist');
    expect(one('.soroe-large').style.fontFamily).toBe(family ?? '');
    expect(one('.soroe-large').textContent).toContain('quick brown fox');
    expect(onLoad.mock.calls[0]?.[0].family).toBe('Geist');
    clear();
    // Preact cleans up after an effect in a later frame, which has no fixed time
    await waitFor(() => onPage.size === 0);
    expect(onPage.size).toBe(0);
  });
  test('follows the text, the size, the style and the axis', async () => {
    await show({ src: GEIST, sample: 'Hello', label: 'Our font' });
    expect(one('section').getAttribute('aria-label')).toBe('Our font');
    await put('textarea', 'Hi \u3042', 'input');
    expect(one('.soroe-large').textContent).toBe('Hi \u3042');
    expect(one('[role="status"]').textContent).toBe('Not in this font: \u3042');
    await put('input[type="range"]', '80', 'input');
    expect(one('.soroe-large').style.fontSize).toBe('80px');
    await put('select', '3', 'change');
    const setting = () => one('.soroe-large').style.fontVariationSettings;
    expect(setting()).toBe('"wght" 700');
    const weight = all('input[type="range"]')[1] as HTMLInputElement;
    weight.value = '450';
    weight.dispatchEvent(new Event('input', { bubbles: true }));
    await flush();
    expect(setting()).toBe('"wght" 450');
    expect((one('select') as HTMLSelectElement).selectedOptions[0]?.textContent).toBe('Custom');
  });
});

describe('the characters', () => {
  test('come in pages, and by script', async () => {
    await show({ src: LONG });
    await open('Characters');
    expect(cells()).toHaveLength(240);
    named('Previous page').click();
    named('Next page').click();
    await flush();
    named('Next page').click();
    await flush();
    named('Next page').click();
    await flush();
    expect(one('.soroe-pages [role="status"]').textContent).toBe('Page 3 of 3');
    expect(cells()).toHaveLength(121);
    await put('select', 'Latn', 'change');
    expect(cells().map((el) => el.textContent)).toEqual(['A']);
  });
  test('one is looked for, chosen, and shown with its code', async () => {
    await show({ src: LONG });
    await open('Characters');
    await put('input[type="search"]', 'U+4E01', 'input');
    expect(cells()).toHaveLength(1);
    cells()[0]?.click();
    await flush();
    expect(cells()[0]?.getAttribute('aria-pressed')).toBe('true');
    expect(all('dd').map((el) => el.textContent)).toEqual([
      'U+4E01',
      '&#x4e01;',
      String.raw`\4e01`,
    ]);
    await put('input[type="search"]', '?', 'input');
    expect(one('.soroe-none').textContent).toBe('No results');
  });
  test('are one stop of the Tab key, and the arrows go through them', async () => {
    await show({ src: LONG });
    await open('Characters');
    const stops = () => cells().filter((el) => el.tabIndex === 0);
    expect(stops()).toHaveLength(1);
    const press = (key: string, more: KeyboardEventInit = {}): boolean =>
      (document.activeElement ?? document.body).dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more }),
      );
    cells()[0]?.focus();
    expect(press('ArrowRight')).toBe(false);
    expect(document.activeElement).toBe(cells()[1] ?? null);
    expect(stops()).toEqual([cells()[1] as HTMLElement]);
    expect(press('ArrowRight', { ctrlKey: true })).toBe(true);
    expect(press('x')).toBe(true);
  });
});

describe('the words', () => {
  test.each([
    ['en', 'Not in this font: \u3042', 'Page 2 of 3'],
    ['ja', 'このフォントに無い文字: \u3042', '3 ページ中 2 ページ目'],
    ['zhHans', '此字体中没有：\u3042', '第 2 页，共 3 页'],
  ] as const)('of %s name what is missing and the page', (language, lacks, page) => {
    expect(ui[language].fontLacks('\u3042')).toBe(lacks);
    expect(ui[language].fontPage(2, 3)).toBe(page);
  });
});

describe('the details', () => {
  test('are what the font says, with a link to the license', async () => {
    await show({ src: new Blob([new Uint8Array(GEIST)]) });
    await open('Details');
    const link = one('a');
    expect(link.getAttribute('href')).toBe('https://openfontlicense.org');
    expect(link.getAttribute('rel')).toContain('noopener');
    expect(all('dt').map((el) => el.textContent)).toContain('Designer');
    expect(all('dd').map((el) => el.textContent)).toContain('WOFF, 31 kB');
  });
  test('of a file that is not looked into: the reason, and its format', async () => {
    await show({ src: PACKED, unpack: () => Promise.reject(new Error('none')) });
    expect(one('section').getAttribute('aria-label')).toBe('WOFF2');
    expect(all('[role="status"]').map((el) => el.textContent)).toEqual(['']);
    await open('Characters');
    expect(one('p').textContent).toContain('cannot look into a WOFF2');
    await open('Details');
    expect(all('dd').map((el) => el.textContent)).toContain('WOFF2, 24 kB');
  });
});

describe('a font that cannot be shown', () => {
  test.each([
    [404, 'missing', 'The font was not found.'],
    [500, 'network', 'The font could not be loaded. Check the connection and try again.'],
  ] as const)('an answer of %d is %s, and can be tried again', async (status, kind, words) => {
    const onError = mock((_kind: string) => undefined);
    answer(() => new Response('', { status }));
    await show({ src: '/a.ttf', onError });
    expect(one('[role="status"]').textContent).toBe(words);
    expect(onError).toHaveBeenCalledWith(kind);
    answer(() => new Response(new Uint8Array(GEIST)));
    one('button').click();
    await waitFor(() => all('[role="tab"]').length === 3);
  });
  test('no connection, no font, and one the browser refuses', async () => {
    globalThis.fetch = Object.assign(() => Promise.reject(new TypeError('offline')), {
      preconnect: () => undefined,
    });
    await show({ src: '/b.ttf' });
    expect(one('[role="status"]').textContent).toContain('Check the connection');
    clear();
    await show({ src: new Uint8Array(20) });
    expect(one('[role="status"]').textContent).toContain('is not a font');
    expect(all('button')).toEqual([]);
    clear();
    refuses = true;
    await show({ src: GEIST });
    expect(one('[role="status"]').textContent).toContain('is not a font');
    expect(onPage.size).toBe(0);
  });
  test('a new URL for the same file, and new bytes over the same memory, load nothing again', async () => {
    const asked = answer(() => new Response(new Uint8Array(GEIST)));
    await show({ src: new URL('https://example.com/a.woff') });
    draw(ui.FontViewer, { src: new URL('https://example.com/a.woff') });
    await flush(60);
    expect(asked).toHaveBeenCalledTimes(1);
    const [first] = onPage;
    draw(ui.FontViewer, { src: new Uint8Array(GEIST.buffer) });
    await waitFor(() => onPage.size === 1 && !onPage.has(first ?? ''));
    const before = [...onPage];
    draw(ui.FontViewer, { src: new Uint8Array(GEIST.buffer) });
    await flush(60);
    expect([...onPage]).toEqual(before);
  });
});

test('in a FilePreview it is given the bytes', () => {
  const { endings, read, view } = ui.fontFiles;
  expect([endings, read]).toEqual([['ttf', 'otf', 'woff', 'woff2'], 'bytes']);
  if (read !== 'bytes') throw new Error('a font is no text');
  expect(view(GEIST, { id: '1', name: 'geist.woff' })).toMatchObject({
    props: { src: GEIST, label: 'geist.woff' },
  });
});
