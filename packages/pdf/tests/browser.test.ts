/**
 * The viewer as an app gets it from npm, bundled as an app would and opened in a real Chrome, with the
 * real pdf.js: what is painted, what can be selected, and that all three frameworks do the same.
 */
import { describe, expect, test } from 'bun:test';
import { join } from 'node:path';

import { JAPANESE, LINKED, manyPages, REPORT, samplePdf } from '../../ui-catalog/stories/samplePdf';
import { chromePage, PAINTED, TEXT } from './chromePage';
import { FRAMEWORKS } from './sampleApp';

const FILES: Record<string, Uint8Array<ArrayBuffer>> = {
  'report.pdf': samplePdf(REPORT),
  'ja.pdf': samplePdf(JAPANESE),
  'long.pdf': samplePdf(manyPages(500)),
  'linked.pdf': samplePdf(LINKED),
  // A file that asks its reader to run a script when it is opened
  'script.pdf': samplePdf(REPORT, 'app.alert("ran"); this.print();'),
  'not-a.pdf': new TextEncoder().encode('<!doctype html><title>Sign in</title>'),
};

const page = chromePage(FILES);
const { seen, open } = page;

/** The color of a pixel of the canvas of page 1, by its place as a part of the page. */
const PIXEL = (x: number, y: number): string =>
  `(() => { const c = document.querySelector('[data-page="1"] canvas'); return [...c.getContext('2d').getImageData(Math.floor(c.width * ${x}), Math.floor(c.height * ${y}), 1, 1).data].join(','); })()`;
const click = (name: string): string => `document.querySelector('[aria-label="${name}"]').click()`;
const FIELD = `document.querySelector('input').value`;

describe.each(FRAMEWORKS)('%s', (framework) => {
  test('paints the pages in sight, with their text over them', async () => {
    await open(framework, 'file=report.pdf');
    expect(await seen<number>(PAINTED(1), 'window.opened')).toBe(4);
    expect(await page.view.evaluate<string>(TEXT(1))).toContain('Quarterly report|');
    // The band of color at the top of the page, and the paper below it
    expect(await page.view.evaluate<string>(PIXEL(0.5, 0.05))).not.toBe('255,255,255,255');
    expect(await page.view.evaluate<string>(PIXEL(0.5, 0.8))).toBe('255,255,255,255');
    expect(
      await page.view.evaluate<number>(`document.querySelectorAll('[data-page]').length`),
    ).toBe(4);
    // At 100% an A4 sheet is 793 CSS pixels wide, and the canvas has the pixels of the screen
    expect(
      await page.view.evaluate<string>(`document.querySelector('[data-page="1"]').style.width`),
    ).toBe('793px');
    expect(
      await page.view.evaluate<string>(
        `document.querySelector('section').getAttribute('aria-label')`,
      ),
    ).toBe('A sample');
  }, 30_000);

  test('the text lies where the page paints it', async () => {
    await open(framework, 'file=report.pdf');
    await seen(PAINTED(1), '1');
    // The title is painted 56 of 595 points from the left, standing on a line 62 of 842 from the top,
    // in letters of 24 points
    const place = await page.view.evaluate<{ left: number; top: number; height: number }>(`(() => {
      const page = document.querySelector('[data-page="1"]').getBoundingClientRect();
      const span = [...document.querySelectorAll('[data-page="1"] span')].find((s) => s.textContent === 'Quarterly report').getBoundingClientRect();
      return { left: (span.left - page.left) / page.width, top: (span.top - page.top) / page.height, height: span.height / page.height };
    })()`);
    expect(place.left).toBeCloseTo(56 / 595, 2);
    expect(place.top).toBeGreaterThan((62 - 24) / 842);
    expect(place.top).toBeLessThan(62 / 842);
    expect(place.top + place.height).toBeGreaterThan(62 / 842);
    expect(place.top + place.height).toBeLessThan((62 + 12) / 842);
  }, 30_000);

  test('the buttons turn the pages and zoom, and the fields follow', async () => {
    await open(framework, 'file=report.pdf');
    await seen(PAINTED(1), '1');
    await page.view.evaluate(click('Next page'));
    expect(await seen<string>(`${FIELD} === '2'`, FIELD)).toBe('2');
    await page.view.evaluate(click('Zoom in'));
    expect(
      await seen<string>(
        `document.querySelector('select').value === '1.1'`,
        `document.querySelector('[data-page="1"]').style.width`,
      ),
    ).toBe('872px');
    expect(
      await page.view.evaluate<string>(
        `document.querySelector('select').selectedOptions[0].textContent`,
      ),
    ).toBe('110%');
    // Still on page 2 after the zoom
    expect(await page.view.evaluate<string>(FIELD)).toBe('2');
    // What a browser sends when a value of the list is chosen: both events
    await page.view.evaluate(
      `(() => { const s = document.querySelector('select'); s.value = 'width'; for (const type of ['input', 'change']) s.dispatchEvent(new Event(type, { bubbles: true })); })()`,
    );
    // 900 wide, less the border of the viewer and a gap on each side
    const width = await seen<string>(
      `document.querySelector('[data-page="1"]').style.width !== '872px'`,
      `document.querySelector('[data-page="1"]').style.width`,
    );
    expect(Number.parseInt(width, 10)).toBeGreaterThan(820);
    expect(Number.parseInt(width, 10)).toBeLessThan(880);
  }, 30_000);

  test('a long file opens at the page it is given, and keeps a handful of canvases', async () => {
    await open(framework, 'file=long.pdf&page=400&zoom=0.5');
    expect(await seen<number>(PAINTED(400), 'window.opened')).toBe(500);
    expect(await page.view.evaluate<string>(FIELD)).toBe('400');
    expect(await page.view.evaluate<string>(TEXT(400))).toContain('Chapter 400');
    expect(
      await page.view.evaluate<number>(`document.querySelectorAll('[data-page] canvas').length`),
    ).toBeLessThanOrEqual(8);
    expect(
      await page.view.evaluate<number>(`document.querySelectorAll('[data-page]').length`),
    ).toBe(500);
  }, 30_000);

  test('a file that is not a PDF, and an address with nothing behind it, say so', async () => {
    await open(framework, 'file=not-a.pdf');
    expect(await seen<string>('window.failed', 'window.failed')).toBe('invalid');
    expect(
      await page.view.evaluate<string>(`document.querySelector('[role="status"]').textContent`),
    ).toBe('This file is not a PDF, or it is damaged.');
    await open(framework, 'file=gone.pdf');
    expect(await seen<string>('window.failed', 'window.failed')).toBe('missing');
  }, 30_000);
});

test('a file with a wider page further down shows its first page whole, in the middle', async () => {
  // Fitted to the width, the page that lies on its side is wider than the window and moves the middle line
  await open('preact', 'file=report.pdf&zoom=width');
  await seen(PAINTED(1), '1');
  const SCROLLER = `(() => { let el = document.querySelector('[data-page]').parentElement; while (!/auto|scroll/.test(getComputedStyle(el).overflowX)) el = el.parentElement; return el; })()`;
  const WIDE = `[...document.querySelectorAll('[data-page]')].some((p) => p.offsetWidth > p.offsetHeight)`;
  // Its size is known when it comes near the window. Only down and up again: nothing moves sideways by itself
  await page.view.evaluate(`${SCROLLER}.scrollTop = 1500`);
  expect(await seen<boolean>(WIDE, WIDE)).toBe(true);
  await page.view.evaluate(`${SCROLLER}.scrollTop = 0`);
  /** How far page 1 stands from the middle of what scrolls, and what scrolls sideways. */
  const ASIDE = `(() => {
    const [page, scroller] = [document.querySelector('[data-page="1"]'), ${SCROLLER}];
    const [a, b] = [page.getBoundingClientRect(), scroller.getBoundingClientRect()];
    return { off: Math.abs(a.left + a.width / 2 - b.left - scroller.clientWidth / 2), sideways: scroller.scrollWidth > scroller.clientWidth };
  })()`;
  const first = await page.view.evaluate<{ off: number; sideways: boolean }>(ASIDE);
  expect(first.sideways).toBe(true);
  expect(first.off).toBeLessThan(2);
  // Larger by the button: what was in the middle stays there
  const before = await page.view.evaluate<string>(
    `document.querySelector('[data-page="1"]').style.width`,
  );
  await page.view.evaluate(click('Zoom in'));
  await seen(`document.querySelector('[data-page="1"]').style.width !== '${before}'`, '1');
  const zoomed = await page.view.evaluate<{ off: number; sideways: boolean }>(ASIDE);
  expect(zoomed.off).toBeLessThan(3);
}, 30_000);

test('the search counts the places in the whole file, colors them and brings them into sight', async () => {
  await open('preact', 'file=long.pdf');
  await seen(PAINTED(1), '1');
  await page.view.evaluate(click('Find in the file'));
  // Every page of the long file says its own number: "page 250" is on one page only
  await seen(`document.querySelector('input[type="search"]')`, '1');
  await page.view.evaluate(`(() => {
    const field = document.querySelector('input[type="search"]');
    field.value = 'page 250';
    field.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  const STATUS = `document.querySelector('[role="search"] [role="status"]').textContent`;
  expect(await seen<string>(`${STATUS} === '1 of 1'`, STATUS)).toBe('1 of 1');
  // The page is brought into sight and painted, and the place is colored where the page paints it
  const place = await seen<{ text: string; inSight: boolean; found: number }>(
    `CSS.highlights.get('soroe-pdf-current')?.size === 1`,
    `(() => {
      const [range] = CSS.highlights.get('soroe-pdf-current');
      const box = range.getBoundingClientRect();
      const frame = document.querySelector('[aria-label="Pages of the PDF"]').getBoundingClientRect();
      return {
        text: String(range),
        inSight: box.top >= frame.top && box.bottom <= frame.bottom && box.height > 0,
        found: CSS.highlights.get('soroe-pdf-found').size,
      };
    })()`,
  );
  expect(place).toEqual({ text: 'page 250', inSight: true, found: 1 });
  expect(await page.view.evaluate<string>(FIELD)).toBe('250');
}, 60_000);

test('the small pictures are painted for the pages in the column, and a press goes to the page', async () => {
  await open('hono', 'file=long.pdf');
  await seen(PAINTED(1), '1');
  await page.view.evaluate(click('Pages'));
  const PICTURES = `document.querySelectorAll('nav canvas').length`;
  const shown = await seen<number>(`${PICTURES} > 2`, PICTURES);
  // 500 buttons, and pictures only for the few in the column and just below it
  expect(await page.view.evaluate<number>(`document.querySelectorAll('nav button').length`)).toBe(
    500,
  );
  expect(shown).toBeLessThan(20);
  // A picture is the page: not blank, and as tall as the page is to its width
  const picture = await page.view.evaluate<{ ink: boolean; shape: number }>(`(() => {
    const canvas = document.querySelector('nav canvas');
    const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    return { ink: pixels.some((value, at) => at % 4 !== 3 && value < 128), shape: canvas.height / canvas.width };
  })()`);
  expect(picture.ink).toBe(true);
  expect(picture.shape).toBeCloseTo(842 / 595, 1);
  await page.view.evaluate(`document.querySelector('nav button[data-thumb="4"]').click()`);
  expect(await seen<string>(`${FIELD} === '4'`, FIELD)).toBe('4');
  expect(
    await page.view.evaluate<string>(`document.querySelector('nav [aria-current]').dataset.thumb`),
  ).toBe('4');
}, 60_000);

test('a link of the file is over its words: a press goes to the page it names', async () => {
  await open('react', 'file=linked.pdf');
  await seen(PAINTED(1), '1');
  const LINK = `document.querySelector('[data-page="1"] a[aria-label="Go to page 4"]')`;
  await seen(`${LINK} !== null`, '1');
  // What is under the pointer in the middle of the words is the link, not the text under it
  const at = await page.view.evaluate<{
    x: number;
    y: number;
    hit: boolean;
    words: boolean;
  }>(`(() => {
    const link = ${LINK};
    const box = link.getBoundingClientRect();
    const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
    const words = [...document.querySelectorAll('[data-page="1"] span')].find((span) => span.textContent === 'Orders by shop');
    const line = words.getBoundingClientRect();
    return { x, y, hit: document.elementFromPoint(x, y) === link, words: line.top < y && y < line.bottom && line.left < x };
  })()`);
  expect(at).toMatchObject({ hit: true, words: true });
  await page.view.click(at.x, at.y);
  expect(await seen<string>(`${FIELD} === '4'`, FIELD)).toBe('4');
  const outside = await page.view.evaluate<string[]>(
    `[...document.querySelectorAll('[data-page="1"] a[target="_blank"]')].map((link) => link.href + ' ' + link.rel)`,
  );
  expect(outside).toEqual(['https://example.com/ noopener noreferrer']);
}, 60_000);

test('Japanese text whose font is not in the file is read with pdf.js’s character maps, on a worker', async () => {
  page.app.asked.length = 0;
  await open('react', 'file=ja.pdf&worker');
  await seen(PAINTED(1), '1');
  expect(await page.view.evaluate<string>(TEXT(1))).toContain('四半期レポート|');
  expect(await page.view.evaluate<string>(TEXT(1))).toContain('返品はどの月も');
  expect(page.app.asked).toContain('/pdfjs/build/pdf.worker.min.mjs');
  expect(page.app.asked).toContain('/pdfjs/cmaps/UniJIS-UTF16-H.bcmap');
}, 30_000);

test('a script inside a PDF does not run: nothing that could run it is ever loaded', async () => {
  page.app.asked.length = 0;
  await open('preact', 'file=script.pdf&worker');
  expect(await seen<number>(PAINTED(1), 'window.opened')).toBe(4);
  // The page is as it was: no dialog stopped it, and nothing asked to print
  expect(await page.view.evaluate<string>(TEXT(1))).toContain('Quarterly report|');
  // pdf.js runs the scripts of a file only in its sandbox, which an app would have to set up
  expect(page.app.asked.filter((path) => /sandbox|quickjs/u.test(path))).toEqual([]);
  expect(page.app.asked).toContain('/pdfjs/build/pdf.worker.min.mjs');
  expect(page.app.asked).toContain('/files/script.pdf');
}, 30_000);

test('pdf.js is a part of the app that is fetched when a viewer appears, not with the app', async () => {
  const files = await Array.fromAsync(
    new Bun.Glob('*.js').scan({ cwd: join(page.app.dir, 'dist/react') }),
  );
  // A name that only pdf.js has
  const withPdfjs: string[] = [];
  for (const file of files) {
    // oxlint-disable-next-line no-await-in-loop -- a few files
    const js = await Bun.file(join(page.app.dir, 'dist/react', file)).text();
    if (js.includes('PDFDocumentLoadingTask')) withPdfjs.push(file);
  }
  expect(withPdfjs.length).toBeGreaterThan(0);
  expect(withPdfjs).not.toContain('react.js');
  expect(withPdfjs.every((file) => file.startsWith('chunk-'))).toBe(true);
});
