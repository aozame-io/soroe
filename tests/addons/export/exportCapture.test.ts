/**
 * The preview half of the export addon: which part of the page is saved, and the file each format gives
 * (tests/exportPage.ts stands in for the layout; the drawing of the page into a canvas is a library's).
 */
import { afterEach, beforeAll, beforeEach, expect, mock, test } from 'bun:test';

import { SAVE, SAVED } from '../../../src/addons/export/shared';
import type { PreviewApi } from '../../../src/previewApi';
import { flush, waitFor } from '../../dom';
import { drawn, find, look, page, place, root, writes } from '../../exportPage';

/** What keeps text on one line, tried in tests/ui/media/uiPictureOneLine.test.ts. */
const HOOKS: Record<string, unknown> = {
  filter: expect.any(Function),
  onCloneNode: expect.any(Function),
};
/** What the library was asked to draw. */
const asked: unknown[][] = [];
await mock.module('#vendor/screenshot.js', () => ({
  domToCanvas: async (...args: unknown[]) => {
    asked.push(args);
    return 'the whole page';
  },
}));

type Listener = (value?: unknown) => void;
const listeners: Record<string, Listener> = {};
const sent: unknown[][] = [];
/** Files handed to the browser: name, type and text. */
const saved: [string, string, string][] = [];
let printed = 0;

beforeAll(async () => {
  const { default: addon } = await import('../../../src/addons/export/preview');
  addon.setup?.({
    on: (event: string, fn: Listener) => {
      listeners[event] = fn;
    },
    emit: (...args: unknown[]) => {
      sent.push(args);
    },
  } as unknown as PreviewApi);
  const blobs = new Map<string, Blob>();
  URL.createObjectURL = (blob: Blob) => {
    blobs.set(`blob:${String(blobs.size)}`, blob);
    return `blob:${String(blobs.size - 1)}`;
  };
  URL.revokeObjectURL = () => undefined;
  document.addEventListener('click', (e) => {
    const link = e.target;
    if (!(link instanceof HTMLAnchorElement) || !link.hasAttribute('download')) return;
    e.preventDefault();
    const blob = blobs.get(link.getAttribute('href') ?? '');
    void (async () => {
      if (blob !== undefined) saved.push([link.download, blob.type, await blob.text()]);
    })();
  });
  globalThis.print = () => {
    printed += 1;
  };
});

/** The page is 800 wide and scrolls to 1200; the window shows it from 100 down. */
function window800(): void {
  Object.entries({ scrollWidth: 800, scrollHeight: 1200 }).forEach(([name, value]) => {
    Object.defineProperty(document.documentElement, name, { value, configurable: true });
  });
  Object.entries({ scrollX: 0, scrollY: 100 }).forEach(([name, value]) => {
    Object.defineProperty(globalThis, name, { value, configurable: true });
  });
}

beforeEach(() => {
  window800();
  sent.length = 0;
  saved.length = 0;
  asked.length = 0;
  drawn.length = 0;
  Reflect.deleteProperty(writes, 'types');
});
afterEach(() => {
  root().innerHTML = '';
});

async function save(format: string, target: string): Promise<unknown> {
  listeners[SAVE]?.({ format, target, name: 'a--b' });
  // The first save loads the code that draws, which takes longer than a fixed wait on a slow machine
  await waitFor(() => sent.length > 0);
  // And then for the text of the file, or for a second answer that should not come
  await flush();
  expect(sent).toHaveLength(1);
  expect(sent[0]?.[0]).toBe(SAVED);
  return sent[0]?.[1];
}

/** A card at 200,300 of the page (the window is scrolled by 100), with a part that is not shown. */
function card(): void {
  const { a, b, gone } = page(
    '<div id="a"><b id="b">x</b></div><div id="gone"></div><p></p>',
    'a',
    'b',
    'gone',
  );
  place(a, [200, 200, 100, 50]);
  place(b, [210, 210, 300, 10]);
  place(gone, [0, 0, 700, 700]);
  look(gone, { visibility: 'hidden' });
}

test('a component as a PNG: the page drawn at twice its size, cut to the box around what is shown and 16 more', async () => {
  card();
  expect(await save('png', 'component')).toEqual({ ok: true, skipped: [] });
  expect(asked).toEqual([
    [document.documentElement, { width: 800, height: 1200, scale: 2, ...HOOKS }],
  ]);
  // From 200 − 16 to 510 + 16 across, from 300 − 16 to 350 + 16 down: 342 × 82, at twice the size
  expect(drawn).toEqual([['drawImage', -368, -568]]);
  expect(saved).toEqual([['a--b.png', 'image/png', '684x164']]);
});

test('a whole page as a WebP: all that scrolls, on white where the page paints nothing', async () => {
  card();
  expect(await save('webp', 'page')).toEqual({ ok: true, skipped: [] });
  expect(drawn).toEqual([
    ['fillRect', '#ffffff', 0, 0, 1600, 2400],
    ['drawImage', -0, -0],
  ]);
  expect(saved).toEqual([['a--b.webp', 'image/webp', '1600x2400']]);
});

test('a page too large for a canvas is drawn smaller; a box at the edge stays inside the page', async () => {
  Object.defineProperty(document.documentElement, 'scrollHeight', {
    value: 80_000,
    configurable: true,
  });
  const { a } = page('<div id="a"></div>', 'a');
  place(a, [0, -100, 800, 50]);
  await save('png', 'component');
  // 64,000,000 pixels at most: 800 × 80,000 fits once
  expect(asked[0]?.[1]).toEqual({ width: 800, height: 80_000, scale: 1, ...HOOKS });
  expect(saved).toEqual([['a--b.png', 'image/png', '800x66']]);
});

test('an empty story is saved as its whole page', async () => {
  page('');
  await save('png', 'component');
  expect(saved).toEqual([['a--b.png', 'image/png', '1600x2400']]);
});

test('a browser that cannot write WebP says so instead of saving a PNG under that name', async () => {
  writes.types = ['image/png'];
  expect(await save('webp', 'page')).toEqual({
    ok: false,
    error: 'This browser cannot write WEBP pictures',
  });
  expect(saved).toEqual([]);
});

test('as an SVG: shapes and text of the box, in the page’s coordinates, with what was left out', async () => {
  card();
  look(find(root(), '#a'), { backgroundColor: 'rgb(255, 0, 0)' });
  look(find(root(), '#b'), { textShadow: 'rgb(255, 0, 0) 1px 1px 0px' });
  expect(await save('svg', 'component')).toEqual({ ok: true, skipped: ['Text shadows'] });
  const [name, type, svg] = saved[0] ?? [];
  expect([name, type]).toEqual(['a--b.svg', 'image/svg+xml']);
  expect(svg).toStartWith(
    '<svg xmlns="http://www.w3.org/2000/svg" width="342" height="82" viewBox="784 784 342 82"><rect x="800" y="800" width="100" height="50" fill="#ff0000"/>',
  );
});

test('as a PDF: the print dialog, with paper of the size of the box and the page moved so that the box is on it', async () => {
  card();
  place(document.body, [8, 8, 784, 1184]);
  const before = printed;
  expect(await save('pdf', 'component')).toEqual({ ok: true, skipped: [] });
  expect(printed).toBe(before + 1);
  const style = document.head.querySelector('style:last-of-type')?.textContent ?? '';
  expect(style).toContain('@page{size:342px 82px;margin:0}');
  expect(style).toContain('print-color-adjust:exact!important');
  expect(style).toContain('html{height:82px!important;overflow:hidden!important}');
  expect(style).toContain(
    'body{position:fixed!important;left:-184px!important;top:-284px!important;width:784px!important;height:1184px!important;',
  );
  // After the dialog, the page is as it was
  globalThis.dispatchEvent(new Event('afterprint'));
  expect(document.head.querySelector('style:last-of-type')?.textContent ?? '').not.toContain(
    '@page',
  );
});
