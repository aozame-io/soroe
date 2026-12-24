/**
 * The viewers as an app gets them from npm, bundled as an app would and opened in a real Chrome: what is
 * on the page, how it is laid out, and that all three frameworks do the same.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';

import { warmChrome } from '../../../tests/chrome';
import { DOCUMENT, longWorkbook, WORKBOOK } from '../../ui-catalog/stories/office/files';
import { sampleDocx } from '../../ui-catalog/stories/office/samples';
import { FRAMEWORKS, sampleApp, type SampleApp } from './sampleApp';

warmChrome();

const [MARKUP, REMOTE] = ['<img src=x onerror="window.ran = true">', '/remote/picture.png'];
const escaped = MARKUP.replaceAll('<', '&lt;').replaceAll('"', '&quot;');
/** Text that looks like HTML, a link that would run a script, and a picture on another server. */
const BAD = sampleDocx({
  body: `<w:p><w:r><w:t>${escaped}</w:t></w:r><w:hyperlink r:id="run"><w:r><w:t>Press me</w:t></w:r></w:hyperlink></w:p><w:p><w:r><w:drawing><wp:inline><wp:docPr id="1" name="x" descr="Far away"/><a:graphic><a:graphicData uri="picture"><pic:pic><pic:blipFill><a:blip r:link="far"/></pic:blipFill></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`,
  links: [
    {
      id: 'run',
      type: 'hyperlink',
      // oxlint-disable-next-line no-script-url -- the kind of address that must not become a link
      target: 'javascript:window.ran=true',
      outside: true,
    },
    { id: 'far', type: 'image', target: REMOTE, outside: true },
  ],
});

let app: SampleApp;
let view: Bun.WebView;

beforeAll(async () => {
  app = await sampleApp({
    'shops.xlsx': WORKBOOK,
    'long.xlsx': longWorkbook(),
    'report.docx': DOCUMENT,
    'bad.docx': BAD,
    'not.docx': new TextEncoder().encode('<!doctype html><title>Sign in</title>'),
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
  await app.stop();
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

const open = (framework: string, query: string): Promise<void> =>
  view.navigate(`${app.url}${framework}.html?${query}`);
const HAS = (text: string): string => `document.body.innerText.includes(${JSON.stringify(text)})`;

describe.each(FRAMEWORKS)('%s', (framework) => {
  test('a workbook opens at its first sheet, and a tab goes to the next', async () => {
    await open(framework, 'file=shops.xlsx');
    expect(await seen<string[]>(HAS('$128,400'), 'window.opened')).toEqual(['Sales', 'Staff']);
    expect(await view.evaluate<boolean>(HAS('Jan 5, 2026'))).toBe(true);
    await view.evaluate(
      `[...document.querySelectorAll('[role="tab"]')].find((tab) => tab.textContent === 'Staff').click()`,
    );
    expect(await seen<boolean>(HAS('Aiko'), HAS('$128,400'))).toBe(false);
  }, 30_000);

  test('of fifty thousand rows only those in sight are in the page', async () => {
    await open(framework, 'file=long.xlsx');
    await seen(HAS('No. 5'), '1');
    expect(await view.evaluate<number>(`document.querySelectorAll('*').length`)).toBeLessThan(2000);
  }, 30_000);

  test('a document shows its text, its picture and its notes', async () => {
    await open(framework, 'file=report.docx');
    await seen(`document.querySelector('img')?.naturalWidth === 2`, '1');
    const place = await view.evaluate<{ title: number; body: number; picture: number }>(`(() => {
      const size = (one) => Number.parseFloat(getComputedStyle(one).fontSize);
      return { title: size(document.querySelector('h1 span')), body: size(document.querySelector('p')), picture: document.querySelector('img').getBoundingClientRect().width };
    })()`);
    expect(place.title).toBeGreaterThan(place.body * 1.5);
    expect(place.picture).toBe(240);
    await view.evaluate(`document.querySelector('[aria-label="Note 1"]').click()`);
    // The note is far below, and comes into sight
    expect(
      await seen<boolean>(
        `document.activeElement.tagName === 'LI'`,
        `(() => { const box = document.activeElement.getBoundingClientRect(); return box.top > 0 && box.bottom < innerHeight; })()`,
      ),
    ).toBe(true);
  }, 30_000);

  test('what is in a file never runs, and nothing outside it is fetched', async () => {
    app.asked.length = 0;
    await open(framework, 'file=bad.docx');
    await seen(HAS('Far away'), '1');
    expect(await view.evaluate<boolean>(HAS(MARKUP))).toBe(true);
    expect(await view.evaluate<number>(`document.querySelectorAll('img, a').length`)).toBe(0);
    expect(await view.evaluate<boolean>('window.ran === undefined')).toBe(true);
    expect(app.asked).not.toContain(REMOTE);
  }, 30_000);

  test('a file of another kind, and an address with nothing behind it, say so', async () => {
    await open(framework, 'file=not.docx');
    expect(await seen<string>('window.failed', 'window.failed')).toBe('invalid');
    await open(framework, 'file=gone.xlsx');
    expect(await seen<string>('window.failed', 'window.failed')).toBe('missing');
    expect(await view.evaluate<boolean>(HAS('The file was not found.'))).toBe(true);
  }, 30_000);

  test('a preview of files opens both, as high as the room it has', async () => {
    await open(framework, 'file=shops.xlsx&preview');
    await seen(HAS('$128,400'), '1');
    await open(framework, 'file=report.docx&preview');
    const box = await seen<{ gap: number; high: number }>(
      `document.querySelector('section[aria-label="report.docx"] h1')`,
      `(() => {
        const viewer = document.querySelector('section[aria-label="report.docx"]');
        const [own, room] = [viewer.getBoundingClientRect(), viewer.parentElement.getBoundingClientRect()];
        return { gap: Math.abs(own.height - room.height), high: own.height };
      })()`,
    );
    expect(box.gap).toBeLessThan(2);
    expect(box.high).toBeGreaterThan(400);
    expect(box.high).toBeLessThan(700);
  }, 30_000);
});
