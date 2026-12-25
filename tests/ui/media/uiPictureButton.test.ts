/** `PictureButton`, and `@soroe/ui/picture` below it: what is made, saved, copied and said (happy-dom). */
import { afterEach, beforeEach, expect, mock, test } from 'bun:test';

import type { PictureButtonProps } from '../../../packages/ui/jsx/index';
import { flush, waitFor } from '../../dom';
import { look, page, place } from '../../exportPage';
import { clear, draw, one } from '../../stage';

type Asked = { width: number; height: number; scale: number; backgroundColor: string | null };
/** What the library was asked to draw, and the node it was given for each it copied. */
const asked: Asked[] = [];
let written = 'image/png';
await mock.module('modern-screenshot', () => ({
  domToCanvas: async (
    element: Element,
    { onCloneEachNode, ...options }: Asked & { onCloneEachNode: (node: Node) => void },
  ) => {
    asked.push(options);
    element.querySelectorAll('*').forEach((el) => {
      onCloneEachNode(el);
    });
    return {
      toBlob: (done: (blob: Blob) => void) => done(new Blob(['pixels'], { type: written })),
    };
  },
}));
const { PictureButton, UiProvider } = await import('../../../packages/ui/jsx/index');
const { ja } = await import('../../../packages/ui/jsx/lib/wordsJa');
const { zhHans } = await import('../../../packages/ui/jsx/lib/wordsZhHans');
const { jsx } = await import('../../../vendor/preact');
const { pictureOf, savePicture } = await import('../../../packages/ui/picture/index');

const blobs: Blob[] = [];
const saved: string[] = [];
const onClick = (e: Event): void => {
  if (!(e.target instanceof HTMLAnchorElement) || e.target.download === '') return;
  e.preventDefault();
  saved.push(e.target.download);
};
beforeEach(() => {
  written = 'image/png';
  asked.length = 0;
  blobs.length = 0;
  saved.length = 0;
  URL.createObjectURL = (blob: Blob) => {
    blobs.push(blob);
    return 'blob:it';
  };
  URL.revokeObjectURL = () => undefined;
  document.addEventListener('click', onClick);
  const { chart, secret } = page(
    '<div id="chart">Sales<i id="secret" data-soroe-no-picture>x</i></div>',
    'chart',
    'secret',
  );
  place(chart, [10, 20, 100, 50]);
  place(secret, [10, 40, 10, 10]);
  look(chart, { backgroundColor: 'rgb(255, 0, 0)' });
});
afterEach(() => {
  clear();
  document.removeEventListener('click', onClick);
});

const chart = (): Element => {
  const el = document.querySelector('#chart');
  if (el === null) throw new Error('no chart');
  return el;
};
const show = async (props: Partial<PictureButtonProps> = {}): Promise<void> => {
  draw(PictureButton, { target: '#chart', ...props });
  await flush();
};
const press = (text: string): void => {
  const at = [...document.querySelectorAll<HTMLElement>('button')].find(
    (el) => el.textContent.trim() === text,
  );
  if (at === undefined) throw new Error(`no ${text}`);
  at.click();
};
const status = (): string => one('[role=status]').textContent;

test('a picture has the pixels, the margin and the color that were asked for', async () => {
  const { blob, skipped } = await pictureOf(chart(), { margin: 8, background: '#fff', scale: 3 });
  expect([blob.type, skipped]).toEqual(['image/png', []]);
  expect(asked[0]).toMatchObject({ width: 116, height: 66, scale: 3, backgroundColor: '#fff' });
});

test('it is see-through and twice as fine by default, and what is left out keeps its place', async () => {
  await pictureOf(chart());
  expect(asked[0]).toMatchObject({ width: 100, height: 50, scale: 2, backgroundColor: null });
  // The library gives its copy of each element; here they are the elements themselves
  expect(document.querySelector<HTMLElement>('#secret')?.style.opacity).toBe('0');
});

test('a very large element gets no more pixels than a phone draws', async () => {
  place(chart(), [0, 0, 8192, 8192]);
  await pictureOf(chart());
  expect(asked[0]?.scale).toBe(0.5);
});

test('an SVG holds the element alone, from its own corner, without what is left out', async () => {
  const { blob } = await pictureOf(chart(), { format: 'svg', margin: 5 });
  const svg = await blob.text();
  expect(blob.type).toBe('image/svg+xml');
  expect(svg).toContain('viewBox="0 0 110 60"');
  expect(svg).toContain('<rect x="5" y="5" width="100" height="50" fill="#ff0000"/>');
  expect(svg).toContain('Sales');
  expect(svg).not.toContain('>x<');
});

test('there is no picture of what takes no room, nor in a format the browser cannot write', async () => {
  // It writes a PNG instead, without a word
  await expect(pictureOf(chart(), { format: 'webp' })).rejects.toThrow('cannot write WEBP');
  place(chart(), [0, 0, 0, 0]);
  await expect(pictureOf(chart())).rejects.toThrow('takes no room');
});

test('a file has the ending of its format', async () => {
  await savePicture(chart(), 'sales');
  await savePicture(chart(), 'sales', { format: 'svg' });
  expect(saved).toEqual(['sales.png', 'sales.svg']);
});

test('the menu saves in the format that is chosen, and says so', async () => {
  const done: string[] = [];
  await show({ name: 'sales', onDone: (action) => void done.push(action) });
  expect(one('[data-soroe-no-picture]').textContent).toContain('Save as a picture');
  press('Save as SVG');
  await waitFor(() => status() === 'Picture saved');
  expect([saved, done]).toEqual([['sales.svg'], ['svg']]);
});

test.each([
  ['en', 'Save as SVG', 'Picture saved. Not in the SVG: Inset shadows, Text shadows'],
  ['ja', 'SVG で保存', '画像を保存しました。SVG に入っていないもの: 内側の影、文字の影'],
  ['zh-CN', '保存为 SVG', '图片已保存。未包含在 SVG 中：内阴影、文字阴影'],
])(
  'what the SVG does not show is said, in the language of the app: %s',
  async (locale, save, said) => {
    look(chart(), {
      boxShadow: 'rgb(0, 0, 0) 0px 0px 4px 0px inset',
      textShadow: 'rgb(0, 0, 0) 1px 1px 2px',
    });
    draw(UiProvider, {
      locale,
      words: { ja, 'zh-Hans': zhHans },
      children: jsx(PictureButton, { target: chart }),
    });
    await flush();
    press(save);
    await waitFor(() => status().includes('SVG'));
    expect(status()).toBe(said);
  },
);

test('with one action there is no menu, and pressing twice makes one picture', async () => {
  await show({ actions: ['png'], label: 'Download' });
  expect(document.querySelector('[role=menu]')).toBeNull();
  press('Download');
  press('Download');
  await waitFor(() => status() === 'Picture saved');
  expect(saved).toEqual(['picture.png']);
});

test('the picture is copied as a PNG, and a refusal is said', async () => {
  const copied: string[] = [];
  let isRefused = false;
  Object.assign(globalThis, {
    ClipboardItem: class {
      data: Record<string, Promise<Blob>>;
      constructor(data: Record<string, Promise<Blob>>) {
        this.data = data;
      }
    },
  });
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
      writeText: () => Promise.resolve(),
      write: async ([item]: { data: Record<string, Promise<Blob>> }[]) => {
        const blob = await item?.data['image/png'];
        if (isRefused) throw new DOMException('no', 'NotAllowedError');
        copied.push(blob?.type ?? '');
      },
    },
  });
  const failed: unknown[] = [];
  await show({ actions: ['copy'], onError: (error) => void failed.push(error) });
  press('Copy the picture');
  await waitFor(() => status() === 'Copied');
  expect(copied).toEqual(['image/png']);
  isRefused = true;
  press('Copy the picture');
  await waitFor(() => document.querySelector('[role=alert]') !== null);
  expect(one('[role=alert]').textContent).not.toBe('');
  expect(failed).toHaveLength(1);
});

test('an element that is not there is a failure that is said', async () => {
  const failed: unknown[] = [];
  await show({ target: '#none', actions: ['png'], onError: (error) => void failed.push(error) });
  press('Save as PNG');
  await waitFor(() => document.querySelector('[role=alert]') !== null);
  expect(one('[role=alert]').textContent).toBe('The picture could not be made.');
  expect(failed).toHaveLength(1);
});
