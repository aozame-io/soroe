/** The PNG file and the sheets for printing, made in a real Chrome: only a browser draws them. */
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { warmChrome } from '../../../tests/chrome';
import { readDiagram } from '../src/file/open';
import { textsOf } from './editorStage';
import { BOX, cells, fileOf, vertex } from './samples';

warmChrome();

let dir: string;
let server: ReturnType<typeof Bun.serve>;
let view: Bun.WebView;
const box = (color: string): string =>
  cells(
    vertex(
      'a',
      'One',
      `fillColor=${color};strokeColor=none;`,
      'x="50" y="50" width="100" height="60"',
    ),
  );

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-png-'));
  const from = (name: string): string => JSON.stringify(join(import.meta.dir, '../src', name));
  await Bun.write(
    join(dir, 'page.ts'),
    `import { drawPng } from ${from('draw/png.ts')};
    import { mathjax } from ${from('math/mathjax.ts')};
    import { readDiagram } from ${from('file/open.ts')};
    import { printDiagram } from ${from('printing.ts')};
    const pixel = async (blob, x, y) => {
      const image = await createImageBitmap(blob);
      const context = new OffscreenCanvas(image.width, image.height).getContext('2d');
      context.drawImage(image, 0, 0);
      return [image.width, image.height, ...context.getImageData(x, y, 1, 1).data];
    };
    window.png = async (file, options, x, y) => pixel(await drawPng(await readDiagram(file), options), x, y);
    window.formula = async (file, x, y) => pixel(await drawPng(await readDiagram(file), { formulas: await mathjax() }), x, y);
    window.bytes = async (file) => [...new Uint8Array(await (await drawPng(await readDiagram(file), { embed: true })).arrayBuffer())];
    // Chrome's own window for printing does not end here, so it is stood in for before the frame asks for it
    window.printing = async (file) => {
      const asked = new Promise((done) => {
        document.addEventListener('load', ({ target }) => {
          const { contentWindow } = target;
          contentWindow.print = () => {
            done(contentWindow.document.querySelectorAll('svg').length);
            contentWindow.dispatchEvent(new Event('afterprint'));
          };
        }, { capture: true, once: true });
      });
      printDiagram(await readDiagram(file), 'plan');
      const before = document.querySelectorAll('iframe').length;
      const sheets = await asked;
      return [before, sheets, document.querySelectorAll('iframe').length];
    };`,
  );
  const built = await Bun.build({ entrypoints: [join(dir, 'page.ts')], target: 'browser' });
  const [script] = built.outputs;
  if (script === undefined) throw new Error('not built');
  const code = await script.text();
  server = Bun.serve({
    port: 0,
    fetch: ({ url }) =>
      url.endsWith('.js')
        ? new Response(code, { headers: { 'content-type': 'text/javascript' } })
        : new Response('<!doctype html><script type="module" src="/page.js"></script>', {
            headers: { 'content-type': 'text/html' },
          }),
  });
  const path = process.env['BUN_CHROME_PATH'];
  const argv = process.getuid?.() === 0 ? ['--no-sandbox'] : [];
  view = new Bun.WebView({
    backend: {
      type: 'chrome',
      url: false,
      argv,
      ...(path === undefined || path === '' ? {} : { path }),
    },
  });
  await view.navigate(server.url.href);
}, 60_000);
afterAll(async () => {
  view.close();
  await server.stop(true);
  await rm(dir, { recursive: true, force: true });
});
const png = (file: string, options: object, x: number, y: number): Promise<number[]> =>
  view.evaluate<number[]>(
    `window.png(${JSON.stringify(file)}, ${JSON.stringify(options)}, ${String(x)}, ${String(y)})`,
  );

test('the picture has two pixels for one, and is white behind', async () => {
  const file = fileOf(box('#ff0000'));
  // 100 × 60 with 10 on each side
  expect(await png(file, {}, 30, 30)).toEqual([240, 160, 255, 0, 0, 255]);
  expect(await png(file, { scale: 1 }, 2, 2)).toEqual([120, 80, 255, 255, 255, 255]);
  expect(await png(file, { background: 'transparent' }, 2, 2)).toEqual([240, 160, 0, 0, 0, 0]);
});
test('a page that is too large for the browser gets fewer pixels, and not an empty picture', async () => {
  const wide = fileOf(
    cells(
      vertex('a', '', 'fillColor=#ff0000;', 'x="0" y="0" width="60" height="60"') +
        vertex('b', '', '', 'x="50000" y="0" width="60" height="60"'),
    ),
  );
  const [width = 0, , ...color] = await png(wide, {}, 12, 12);
  expect(width).toBeGreaterThan(20_000);
  expect(width).toBeLessThan(100_000);
  expect(color).toEqual([255, 0, 0, 255]);
}, 30_000);
test('a formula is in the picture', async () => {
  const square = String.raw`$$\blacksquare$$`;
  const file = JSON.stringify(
    fileOf(cells(vertex('a', square, 'fontSize=80;fontColor=#ff0000;strokeColor=none;', BOX))),
  );
  const [width, height, ...color] = await view.evaluate<number[]>(
    `window.formula(${file}, 140, 80)`,
  );
  expect([width, height]).toEqual([280, 258]);
  expect(color).toEqual([255, 0, 0, 255]);
});
test('the picture carries the drawing', async () => {
  const bytes = await view.evaluate<number[]>(
    `window.bytes(${JSON.stringify(fileOf(box('#ff0000')))})`,
  );
  expect(textsOf(await readDiagram(new Blob([Uint8Array.from(bytes)])))).toEqual(['One']);
});
test('every page is in the frame that is printed', async () => {
  const file = JSON.stringify(fileOf(box('#ff0000'), box('#00ff00')));
  // The frame that is printed is gone after that
  expect(await view.evaluate<number[]>(`window.printing(${file})`)).toEqual([1, 2, 0]);
});
