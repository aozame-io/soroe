/**
 * The viewer as an app gets it from npm, bundled as an app would and opened in a real Chrome, with the
 * real pdf.js: what is painted, what can be selected, and that all three frameworks do the same.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { warmChrome } from '../../../tests/chrome';
import { JAPANESE, manyPages, REPORT, samplePdf } from '../../ui-catalog/stories/samplePdf';
import { packUi } from '../../ui/pack';
import { packPdf } from '../pack';

warmChrome();

const FRAMEWORKS = ['react', 'preact', 'hono'] as const;
type Framework = (typeof FRAMEWORKS)[number];

const FILES: Record<string, Uint8Array<ArrayBuffer>> = {
  'report.pdf': samplePdf(REPORT),
  'ja.pdf': samplePdf(JAPANESE),
  'long.pdf': samplePdf(manyPages(500)),
  // A file that asks its reader to run a script when it is opened
  'script.pdf': samplePdf(REPORT, 'app.alert("ran"); this.print();'),
  'not-a.pdf': new TextEncoder().encode('<!doctype html><title>Sign in</title>'),
};

const MOUNT: Record<Framework, string> = {
  react: `import { createRoot } from 'react-dom/client';
    const mount = (node, root) => createRoot(root).render(node);`,
  preact: `import { render } from 'preact';
    const mount = (node, root) => render(node, root);`,
  hono: `import { render } from 'hono/jsx/dom';
    const mount = (node, root) => render(node, root);`,
};

let app: string;
let server: ReturnType<typeof Bun.serve>;
let view: Bun.WebView;
/** What was asked of the server, by the page and by pdf.js's worker. */
const asked: string[] = [];

/** The page of one framework: a viewer on the file, the zoom and the worker that the address names. */
async function bundle(framework: Framework): Promise<void> {
  const entry = join(app, `${framework}.tsx`);
  await Bun.write(
    entry,
    `/** @jsxRuntime automatic */
/** @jsxImportSource ${framework === 'hono' ? 'hono/jsx' : framework} */
import { PdfViewer } from '@soroe/pdf/${framework}';
import { UiProvider } from '@soroe/ui/${framework}';
${MOUNT[framework]}
const asked = new URLSearchParams(location.search);
const zoom = asked.get('zoom');
mount(
  <UiProvider>
    <PdfViewer
      src={'/files/' + asked.get('file')}
      label="A sample"
      download
      assets="/pdfjs/"
      worker={asked.has('worker') ? '/pdfjs/build/pdf.worker.min.mjs' : undefined}
      page={asked.has('page') ? Number(asked.get('page')) : undefined}
      zoom={zoom === null ? 1 : zoom === 'width' ? zoom : Number(zoom)}
      onLoad={(file) => { window.opened = file.pages; }}
      onError={(error) => { window.failed = error.kind; }}
    />
  </UiProvider>,
  document.getElementById('root'),
);`,
  );
  const built = await Bun.build({
    entrypoints: [entry],
    outdir: join(app, 'dist', framework),
    target: 'browser',
    conditions: ['browser'],
    splitting: true,
    define: { 'process.env.NODE_ENV': '"production"' },
  });
  if (!built.success) throw new Error(`no page for ${framework}`);
  const css = built.outputs.find(({ path }) => path.endsWith('.css'));
  await Bun.write(
    join(app, `${framework}.html`),
    `<!doctype html><html lang="en"><meta charset="utf-8">
<link rel="stylesheet" href="/dist/${framework}/${css === undefined ? '' : css.path.split('/').at(-1)}">
<style>section { height: 500px }</style>
<body><div id="root"></div><script type="module" src="/dist/${framework}/${framework}.js"></script>`,
  );
}

beforeAll(async () => {
  app = await mkdtemp(join(tmpdir(), 'soroe-pdf-'));
  const packed = (name: string): string => join(app, 'node_modules/@soroe', name);
  await Promise.all([packPdf(packed('pdf')), packUi(packed('ui'))]);
  const installed = (name: string): string =>
    dirname(Bun.resolveSync(`${name}/package.json`, import.meta.dir));
  await mkdir(join(app, 'node_modules'), { recursive: true });
  await Promise.all(
    ['react', 'react-dom', 'scheduler', 'preact', 'hono', 'pdfjs-dist'].map((name) =>
      symlink(installed(name), join(app, 'node_modules', name)),
    ),
  );
  await Promise.all(FRAMEWORKS.map(bundle));
  const pdfjs = installed('pdfjs-dist');
  server = Bun.serve({
    port: 0,
    fetch({ url }) {
      const { pathname } = new URL(url);
      asked.push(pathname);
      const file = FILES[pathname.replace('/files/', '')];
      if (file !== undefined)
        return new Response(file, { headers: { 'content-type': 'application/pdf' } });
      if (pathname.startsWith('/files/')) return new Response('nothing here', { status: 404 });
      // A copy of pdf.js's folder, as the guide tells an app to serve it
      if (pathname.startsWith('/pdfjs/'))
        return new Response(Bun.file(join(pdfjs, pathname.slice(7))));
      return new Response(Bun.file(join(app, pathname)));
    },
  });
  const path = process.env['BUN_CHROME_PATH'];
  const argv = process.getuid?.() === 0 ? ['--no-sandbox'] : [];
  view = new Bun.WebView({
    backend:
      path === undefined || path === ''
        ? { type: 'chrome', url: false, argv }
        : { type: 'chrome', url: false, path, argv },
    width: 900,
    height: 700,
  });
}, 180_000);
afterAll(async () => {
  view.close();
  await server.stop(true);
  await rm(app, { recursive: true, force: true });
});

/** What the page says about itself, once `ready` is true there. */
async function seen<T>(ready: string, value: string): Promise<T> {
  for (let tries = 0; tries < 200; tries += 1) {
    // oxlint-disable-next-line no-await-in-loop -- asks again until the page has got there
    if (await view.evaluate<boolean>(`Boolean(${ready})`)) return view.evaluate<T>(value);
    // oxlint-disable-next-line no-await-in-loop -- as above
    await Bun.sleep(50);
  }
  throw new Error(
    `never true in the page: ${ready}\n${await view.evaluate<string>('document.body.innerText')}`,
  );
}

const open = (framework: Framework, query: string): Promise<void> =>
  view.navigate(`${server.url.href}${framework}.html?${query}`);

/** A page is painted when its canvas and the text over it are there. */
const PAINTED = (page: number): string =>
  `document.querySelector('[data-page="${page}"] canvas') && document.querySelector('[data-page="${page}"] span')`;
const TEXT = (page: number): string =>
  `[...document.querySelectorAll('[data-page="${page}"] span')].map((span) => span.textContent).join('|')`;
/** The color of a pixel of the canvas of page 1, by its place as a part of the page. */
const PIXEL = (x: number, y: number): string =>
  `(() => { const c = document.querySelector('[data-page="1"] canvas'); return [...c.getContext('2d').getImageData(Math.floor(c.width * ${x}), Math.floor(c.height * ${y}), 1, 1).data].join(','); })()`;
const click = (name: string): string => `document.querySelector('[aria-label="${name}"]').click()`;
const FIELD = `document.querySelector('input').value`;

describe.each(FRAMEWORKS)('%s', (framework) => {
  test('paints the pages in sight, with their text over them', async () => {
    await open(framework, 'file=report.pdf');
    expect(await seen<number>(PAINTED(1), 'window.opened')).toBe(4);
    expect(await view.evaluate<string>(TEXT(1))).toContain('Quarterly report|');
    // The band of color at the top of the page, and the paper below it
    expect(await view.evaluate<string>(PIXEL(0.5, 0.05))).not.toBe('255,255,255,255');
    expect(await view.evaluate<string>(PIXEL(0.5, 0.8))).toBe('255,255,255,255');
    expect(await view.evaluate<number>(`document.querySelectorAll('[data-page]').length`)).toBe(4);
    // At 100% an A4 sheet is 793 CSS pixels wide, and the canvas has the pixels of the screen
    expect(
      await view.evaluate<string>(`document.querySelector('[data-page="1"]').style.width`),
    ).toBe('793px');
    expect(
      await view.evaluate<string>(`document.querySelector('section').getAttribute('aria-label')`),
    ).toBe('A sample');
  }, 30_000);

  test('the text lies where the page paints it', async () => {
    await open(framework, 'file=report.pdf');
    await seen(PAINTED(1), '1');
    // The title is painted 56 of 595 points from the left, standing on a line 62 of 842 from the top,
    // in letters of 24 points
    const place = await view.evaluate<{ left: number; top: number; height: number }>(`(() => {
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
    await view.evaluate(click('Next page'));
    expect(await seen<string>(`${FIELD} === '2'`, FIELD)).toBe('2');
    await view.evaluate(click('Zoom in'));
    expect(
      await seen<string>(
        `document.querySelector('select').value === '1.1'`,
        `document.querySelector('[data-page="1"]').style.width`,
      ),
    ).toBe('872px');
    expect(
      await view.evaluate<string>(
        `document.querySelector('select').selectedOptions[0].textContent`,
      ),
    ).toBe('110%');
    // Still on page 2 after the zoom
    expect(await view.evaluate<string>(FIELD)).toBe('2');
    // What a browser sends when a value of the list is chosen: both events
    await view.evaluate(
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
    expect(await view.evaluate<string>(FIELD)).toBe('400');
    expect(await view.evaluate<string>(TEXT(400))).toContain('Chapter 400');
    expect(
      await view.evaluate<number>(`document.querySelectorAll('[data-page] canvas').length`),
    ).toBeLessThanOrEqual(8);
    expect(await view.evaluate<number>(`document.querySelectorAll('[data-page]').length`)).toBe(
      500,
    );
  }, 30_000);

  test('a file that is not a PDF, and an address with nothing behind it, say so', async () => {
    await open(framework, 'file=not-a.pdf');
    expect(await seen<string>('window.failed', 'window.failed')).toBe('invalid');
    expect(
      await view.evaluate<string>(`document.querySelector('[role="status"]').textContent`),
    ).toBe('This file is not a PDF, or it is damaged.');
    await open(framework, 'file=gone.pdf');
    expect(await seen<string>('window.failed', 'window.failed')).toBe('missing');
  }, 30_000);
});

test('Japanese text whose font is not in the file is read with pdf.js’s character maps, on a worker', async () => {
  asked.length = 0;
  await open('react', 'file=ja.pdf&worker');
  await seen(PAINTED(1), '1');
  expect(await view.evaluate<string>(TEXT(1))).toContain('四半期レポート|');
  expect(await view.evaluate<string>(TEXT(1))).toContain('返品はどの月も');
  expect(asked).toContain('/pdfjs/build/pdf.worker.min.mjs');
  expect(asked).toContain('/pdfjs/cmaps/UniJIS-UTF16-H.bcmap');
}, 30_000);

test('a script inside a PDF does not run: nothing that could run it is ever loaded', async () => {
  asked.length = 0;
  await open('preact', 'file=script.pdf&worker');
  expect(await seen<number>(PAINTED(1), 'window.opened')).toBe(4);
  // The page is as it was: no dialog stopped it, and nothing asked to print
  expect(await view.evaluate<string>(TEXT(1))).toContain('Quarterly report|');
  // pdf.js runs the scripts of a file only in its sandbox, which an app would have to set up
  expect(asked.filter((path) => /sandbox|quickjs/u.test(path))).toEqual([]);
  expect(asked).toContain('/pdfjs/build/pdf.worker.min.mjs');
  expect(asked).toContain('/files/script.pdf');
}, 30_000);

test('pdf.js is a part of the app that is fetched when a viewer appears, not with the app', async () => {
  const files = await Array.fromAsync(new Bun.Glob('*.js').scan({ cwd: join(app, 'dist/react') }));
  // A name that only pdf.js has
  const withPdfjs: string[] = [];
  for (const file of files) {
    // oxlint-disable-next-line no-await-in-loop -- a few files
    const js = await Bun.file(join(app, 'dist/react', file)).text();
    if (js.includes('PDFDocumentLoadingTask')) withPdfjs.push(file);
  }
  expect(withPdfjs.length).toBeGreaterThan(0);
  expect(withPdfjs).not.toContain('react.js');
  expect(withPdfjs.every((file) => file.startsWith('chunk-'))).toBe(true);
});
