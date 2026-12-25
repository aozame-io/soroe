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
  // oxlint-disable-next-line no-restricted-syntax -- asks again until the page has got there
  for (let tries = 0; tries < 200; tries += 1) {
    // oxlint-disable-next-line no-await-in-loop -- as above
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

  test('a comment is marked where its words stand, and selected words can be commented on', async () => {
    await open(framework, 'file=report.docx&comments');
    const pin = `document.querySelector('[aria-label="Comment by Ada: Which?"]')`;
    const mark = `document.querySelector('.soroe-remark, [class*="remark"]')`;
    // The marks are measured again a frame after the paragraphs above them get their real height
    await seen(
      `${pin} && ${mark} && (() => {
        const [words, mark] = [[...document.querySelectorAll('p span')].find((one) => one.textContent === 'three of five').getBoundingClientRect(), ${mark}.getBoundingClientRect()];
        return ['left', 'top', 'bottom'].every((side) => Math.abs(mark[side] - words[side]) < 3);
      })()`,
      '1',
    );
    await view.evaluate(`(() => {
      const item = [...document.querySelectorAll('li')].find((one) => one.textContent.includes('Fewer returns'));
      const walker = document.createTreeWalker(item, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode();
      while (!node.data.startsWith('Fewer')) node = walker.nextNode();
      getSelection().setBaseAndExtent(node, 0, node, 13);
    })()`);
    const button = `[...document.querySelectorAll('button')].find((one) => one.textContent.trim() === 'Comment')`;
    await seen(button, `${button}.click()`);
    const field = `document.querySelector('textarea[aria-label="New comment"]')`;
    await seen(
      `document.activeElement === ${field}`,
      `(() => {
        const field = ${field};
        field.value = 'How many?';
        field.dispatchEvent(new Event('input', { bubbles: true }));
        field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true, cancelable: true }));
      })()`,
    );
    expect(
      await seen<{ block: number; quote: { text: string } }>(
        'window.threads.length === 3',
        'window.threads[2].place',
      ),
    ).toMatchObject({ block: 6, quote: { text: 'Fewer returns' } });
    await seen(`document.querySelector('[aria-label="Comment by You: How many?"]')`, '1');
  }, 30_000);

  test('a comment that is chosen in the list comes into sight', async () => {
    await open(framework, 'file=report.docx&comments');
    const pin = `document.querySelector('[aria-label="Comment by Ada: Enough?"]')`;
    await seen(
      pin,
      `document.querySelector('button[aria-pressed="false"][title="Comments"]').click()`,
    );
    const inSight = `(() => { const box = ${pin}.getBoundingClientRect(); return box.top > 0 && box.bottom < 641; })()`;
    expect(await view.evaluate<boolean>(inSight)).toBe(false);
    const card = `document.querySelector('[data-comment="far"] button')`;
    await seen(card, `${card}.click()`);
    await seen(inSight, '1');
  }, 30_000);

  test('a comment on a cell follows it, and the list goes to the sheet of another', async () => {
    await open(framework, 'file=shops.xlsx&comments');
    const pin = (text: string): string =>
      `document.querySelector('[aria-label="Comment by Ada: ${text}"]')`;
    // Row 7 in this file, and not row 6 as in the comment
    expect(
      await seen<string>(pin('Which?'), `${pin('Which?')}.closest('[role="gridcell"]').id`),
    ).toEndWith('-6-2');
    await view.evaluate(`document.querySelector('button[title="Comments"]').click()`);
    const card = `document.querySelector('[data-comment="far"] button')`;
    await seen(card, `${card}.click()`);
    expect(
      await seen<string>(
        pin('Enough?'),
        `document.querySelector('[aria-selected="true"][role="tab"]').textContent`,
      ),
    ).toBe('Staff');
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
