/**
 * pdf.js as the viewer's engine (src/pdfjs.ts), on files written for the stories: the real pdf.js reads
 * them here, on this thread. What a browser adds (the worker, Japanese text, the fonts of the device) is
 * seen by the stories, which `mise run test:stories` runs in Chrome.
 */
import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test';

import { createCanvas, Path2D } from '@napi-rs/canvas';

import { setupDom } from '../../../tests/dom';
import { REPORT, samplePdf } from '../../ui-catalog/stories/samplePdf';
import { PdfError, type PdfFile } from '../src/engine';

// The server of this test answers with Bun's own Response, not the one happy-dom puts in its place
const Answer = Response;
// The files come from a server of this test, on another port than the page
setupDom('', { fetch: { disableSameOriginPolicy: true } });
const { kindOf, pdfjsEngine } = await import('../src/pdfjs');

const PDFJS = `${import.meta.dir}/../../../node_modules/pdfjs-dist`;
// What a browser has and happy-dom has not: pdf.js draws its paths with it
Object.assign(globalThis, { Path2D });
const bytes = samplePdf(REPORT);
const files: PdfFile[] = [];
let server: ReturnType<typeof Bun.serve> | undefined;

beforeAll(() => {
  server = Bun.serve({
    port: 0,
    fetch({ url }) {
      const { pathname } = new URL(url);
      if (pathname === '/report.pdf') return new Answer(bytes);
      // pdf.js's data, as an app serves a copy of it
      if (pathname.startsWith('/pdfjs/'))
        return new Answer(Bun.file(`${PDFJS}${pathname.slice(6)}`));
      return new Answer('nothing here', { status: 404 });
    },
  });
});
afterAll(async () => {
  files.forEach((file) => {
    file.close();
  });
  await server?.stop(true);
});

async function open(
  source: Parameters<ReturnType<typeof pdfjsEngine>['open']>[0],
): Promise<PdfFile> {
  const file = await pdfjsEngine({ assets: new URL('/pdfjs', server?.url).href }).open(source, {})
    .promise;
  files.push(file);
  return file;
}

const kindOfFailure = async (promise: Promise<unknown>): Promise<string> => {
  try {
    await promise;
    return 'opened';
  } catch (error) {
    return error instanceof PdfError ? error.kind : `not a PdfError: ${String(error)}`;
  }
};

describe('opening', () => {
  test('bytes: the pages, their sizes in CSS pixels, and the bytes back to save', async () => {
    const file = await open(bytes);
    expect(file.pages).toBe(4);
    const [first, third] = await Promise.all([file.page(1), file.page(3)]);
    // A4 is 595 × 842 points; a CSS pixel is 3/4 of a point
    expect([first.width, first.height].map((n) => Number(n.toFixed(2)))).toEqual([793.33, 1122.67]);
    expect([third.width, third.height].map((n) => Number(n.toFixed(2)))).toEqual([1122.67, 793.33]);
    expect(await file.data()).toEqual(bytes);
  });

  test('the app keeps its bytes: pdf.js gets a copy to take away', async () => {
    const mine = samplePdf(REPORT);
    await open(mine);
    await open(mine.buffer);
    await open(new Blob([mine]));
    expect(mine.byteLength).toBe(bytes.byteLength);
    expect(mine).toEqual(bytes);
  });

  test('a page that the file turns is as wide as it is shown', async () => {
    const file = await open(samplePdf([{ title: 'Scan', lines: [], rotate: 90 }]));
    const page = await file.page(1);
    expect(page.width).toBeGreaterThan(page.height);
  });

  test('an address: the file is fetched, and how much has arrived is said', async () => {
    const parts: number[] = [];
    const engine = pdfjsEngine();
    const file = await engine.open(new URL('/report.pdf', server?.url), {
      onProgress(part) {
        parts.push(part);
      },
      withCredentials: false,
    }).promise;
    files.push(file);
    expect(file.pages).toBe(4);
    expect(parts.at(-1)).toBe(1);
  });

  test('what fails says how: nothing at the address, not a PDF', async () => {
    const engine = pdfjsEngine();
    const missing = engine.open(`${server?.url.href ?? ''}no-such.pdf`, {}).promise;
    expect(await kindOfFailure(missing)).toBe('missing');
    const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
    expect(await kindOfFailure(engine.open(png, { password: 'x' }).promise)).toBe('invalid');
  });

  test('a file that is given up while it opens is not read to the end', async () => {
    const opening = pdfjsEngine().open(bytes, {});
    opening.cancel();
    expect(await kindOfFailure(opening.promise)).not.toBe('opened');
    const late = pdfjsEngine().open(new Blob([bytes]), {});
    await Promise.resolve();
    late.cancel();
    expect(await kindOfFailure(late.promise)).not.toBe('opened');
  });

  test('a file given up at any moment of its opening leaves no error behind that nobody waits for', async () => {
    // Without a worker pdf.js reads on this thread, and what its reading throws when the file goes away
    // under it ("Worker was terminated") lands on the page itself. Such an error fails this test
    const ends: string[] = [];
    // oxlint-disable-next-line no-restricted-syntax -- one opening at a time, each given up a step later
    for (let hops = 0; hops < 60; hops += 1) {
      const opening = pdfjsEngine().open(bytes, {});
      // oxlint-disable-next-line no-restricted-syntax, no-await-in-loop -- each round lets one more step of the opening run
      for (let hop = 0; hop < hops; hop += 1) await Promise.resolve();
      opening.cancel();
      // An opening that had come to its end before it was given up has a file, which is closed as the viewer does
      const closed = (async () => {
        const file = await opening.promise;
        file.close();
      })();
      // oxlint-disable-next-line no-await-in-loop -- as above
      ends.push(await kindOfFailure(closed));
    }
    await Bun.sleep(50);
    expect(ends[0]).not.toBe('opened');
  });

  test('the worker of the app is the one pdf.js is told, as a whole address', async () => {
    const file = await pdfjsEngine({ worker: '/pdfjs/pdf.worker.min.mjs' }).open(bytes, {}).promise;
    files.push(file);
    const { GlobalWorkerOptions } = await import('pdfjs-dist');
    expect(GlobalWorkerOptions.workerSrc).toBe('http://localhost:6006/pdfjs/pdf.worker.min.mjs');
    GlobalWorkerOptions.workerSrc = '';
  });
});

describe('the kinds of failure', () => {
  test('are told from what pdf.js throws', () => {
    const thrown = (name: string, more: object = {}): object => ({ name, ...more });
    expect(kindOf(thrown('PasswordException'))).toBe('password');
    expect(kindOf(thrown('InvalidPDFException'))).toBe('invalid');
    expect(kindOf(thrown('ResponseException', { status: 404 }))).toBe('missing');
    expect(kindOf(thrown('ResponseException', { status: 410 }))).toBe('missing');
    expect(kindOf(thrown('ResponseException', { status: 500 }))).toBe('network');
    expect(kindOf(thrown('ResponseException'))).toBe('network');
    expect(kindOf(new TypeError('Failed to fetch'))).toBe('network');
    expect(kindOf(new Error('anything else'))).toBe('unknown');
    expect(kindOf('a text')).toBe('unknown');
    expect(kindOf(null)).toBe('unknown');
  });
});

describe('a page', () => {
  /** A canvas that paints, which happy-dom's does not. */
  const canvasOf = (): HTMLCanvasElement => createCanvas(1, 1) as unknown as HTMLCanvasElement;

  test('is painted with as many pixels as it is asked for', async () => {
    const file = await open(bytes);
    const page = await file.page(1);
    const canvas = canvasOf();
    await page.draw(canvas, { scale: 0.5, pixelRatio: 2 }).promise;
    expect([canvas.width, canvas.height]).toEqual([793, 1122]);
    const context = canvas.getContext('2d');
    const pixel = (x: number, y: number): number[] => [
      ...(context?.getImageData(x, y, 1, 1).data ?? []),
    ];
    // The band of color at the top, and the white of the paper below it
    expect(pixel(400, 40).slice(0, 3)).not.toEqual([255, 255, 255]);
    expect(pixel(400, 900)).toEqual([255, 255, 255, 255]);
    page.release();
  });

  test('painting that is given up is not a failure', async () => {
    const file = await open(bytes);
    const page = await file.page(2);
    const task = page.draw(canvasOf(), { scale: 1, pixelRatio: 1 });
    task.cancel();
    await expect(task.promise).resolves.toBeUndefined();
  });

  test('its text is laid over it at the scale of the page, to select and to read', async () => {
    const file = await open(bytes);
    const page = await file.page(1);
    const container = document.createElement('div');
    document.body.append(container);
    // pdf.js measures the text with a canvas, which happy-dom's is not
    const measuring = spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
      function measured(this: HTMLCanvasElement) {
        // The context of a canvas that paints, which says it belongs to this element
        const context: unknown = createCanvas(1, 1).getContext('2d');
        Object.defineProperty(context, 'canvas', { value: this });
        // getContext has an answer for each kind of context; pdf.js asks for 2d only
        return context as never;
      },
    );
    try {
      await page.text(container, { scale: 2 }).promise;
    } finally {
      measuring.mockRestore();
    }
    expect(container.style.getPropertyValue('--total-scale-factor')).toBe(String((2 * 96) / 72));
    expect(container.style.getPropertyValue('--scale-round-x')).toBe('1px');
    const spans = [...container.querySelectorAll('span')].map((span) => span.textContent);
    expect(spans.slice(0, 2)).toEqual([
      'Quarterly report',
      'Orders grew by 12% over the last quarter.',
    ]);
    // The text to search is the text on the page, piece for piece: a found place is marked where it is
    const onPage = [...container.querySelectorAll('span, br')]
      .map((piece) => (piece.localName === 'br' ? '\n' : piece.textContent))
      .join('');
    expect(await file.text(1)).toBe(onPage);
    expect(onPage).toStartWith('Quarterly report\n');
    const given = page.text(container, { scale: 1 });
    given.cancel();
    await expect(given.promise).resolves.toBeUndefined();
    container.remove();
  });
});

describe('the links of a page', () => {
  const linked = samplePdf([
    {
      title: 'Contents',
      lines: ['The numbers', 'Our site', 'A trap', 'Nowhere'],
      links: [
        { line: 0, to: 3 },
        { line: 1, to: 'https://example.com/shop?id=1' },
        // oxlint-disable-next-line no-script-url -- what a PDF may name, and what must not become a link
        { line: 2, to: 'javascript:alert(1)' },
      ],
    },
    { title: 'Between', lines: [] },
    { title: 'The numbers', lines: [], rotate: 90 },
  ]);

  test('are where the file puts them, and lead to a page or an address; a script is no address', async () => {
    const file = await open(linked);
    const page = await file.page(1);
    const links = await page.links();
    // pdf.js itself gives no address for `javascript:`; the viewer would refuse it too
    expect(links.map(({ url, page: to }) => url ?? to)).toEqual([
      3,
      'https://example.com/shop?id=1',
    ]);
    const [first] = links;
    // The line is 150 points under the top of the page and 56 from its left: in CSS pixels, 4/3 of that
    expect(first?.left).toBeCloseTo((56 * 4) / 3, 3);
    expect(first?.top).toBeCloseTo(((150 + 5 - 18) * 4) / 3, 3);
    expect(first?.height).toBeCloseTo((18 * 4) / 3, 3);
    expect(first?.width).toBeCloseTo(('The numbers'.length * 6 * 4) / 3, 3);
    const second = await file.page(2);
    expect(await second.links()).toEqual([]);
  });
});
