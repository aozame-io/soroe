/**
 * The preview half of the export addon: which part of the page is saved, and the file each format gives
 * (tests/support/exportPage.ts stands in for the layout; Najimu makes the picture).
 */
import { afterEach, beforeAll, beforeEach, expect, mock, test } from 'bun:test';

import type { PreviewApi } from '../../../src/previewApi';
import { SAVE, SAVED } from '../../../src/ui/addons/export/shared';
import { flush, waitFor } from '../../support/dom';
import { find, look, page, place, root } from '../../support/exportPage';

/** The pictures that Najimu was asked for. An SVG it draws itself; happy-dom paints no other. */
const asked: unknown[][] = [];
const picture = await import('#ui/picture');
const { savePicture } = picture;
/** Set to be a browser that cannot write the picture. */
let broken: string | undefined;
await mock.module('#ui/picture', () => ({
  ...picture,
  savePicture: async (...args: Parameters<typeof savePicture>) => {
    asked.push(args);
    if (broken !== undefined) throw new Error(broken);
    return args[2]?.format === 'svg' ? savePicture(...args) : [];
  },
}));
/** The part of the page and the color behind it that were asked for. */
const wanted = (
  format: string,
  [x, y, width, height]: [number, number, number, number],
  background?: string,
): unknown[][] => [
  [
    document.documentElement,
    'a--b',
    { format, area: { x, y, width, height }, maxPixels: 64_000_000, background },
  ],
];

type Listener = (value?: unknown) => void;
const listeners: Record<string, Listener> = {};
const sent: unknown[][] = [];
/** Files handed to the browser: name, type and text. */
const saved: [string, string, string][] = [];
let printed = 0;

beforeAll(async () => {
  const { default: addon } = await import('../../../src/ui/addons/export/preview');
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
  broken = undefined;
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

test('a component as a PNG: the box around what is shown and 16 more', async () => {
  card();
  expect(await save('png', 'component')).toEqual({ ok: true, skipped: [] });
  // From 200 − 16 to 510 + 16 across, from 300 − 16 to 350 + 16 down
  expect(asked).toEqual(wanted('png', [184, 284, 342, 82]));
});

test('a whole page as a WebP: all that scrolls, on white where the page paints nothing', async () => {
  card();
  expect(await save('webp', 'page')).toEqual({ ok: true, skipped: [] });
  expect(asked).toEqual(wanted('webp', [0, 0, 800, 1200], '#ffffff'));
});

test('a box at the edge stays inside the page', async () => {
  const { a } = page('<div id="a"></div>', 'a');
  place(a, [0, -100, 800, 50]);
  await save('png', 'component');
  expect(asked).toEqual(wanted('png', [0, 0, 800, 66]));
});

test('an empty story is saved as its whole page', async () => {
  page('');
  await save('png', 'component');
  expect(asked).toEqual(wanted('png', [0, 0, 800, 1200]));
});

test('what keeps the picture from being made is told', async () => {
  broken = 'This browser cannot write WEBP pictures';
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
    '<svg xmlns="http://www.w3.org/2000/svg" width="342" height="82" viewBox="0 0 342 82"><rect x="16" y="16" width="100" height="50" fill="#ff0000"/>',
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
