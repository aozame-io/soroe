/** Comments on a PDF in a real Chrome, where words have a place: the same in all three frameworks. */
import { describe, expect, test } from 'bun:test';

import { REPORT, samplePdf } from '../../ui-catalog/stories/samplePdf';
import { chromePage, PAINTED } from './chromePage';
import { FRAMEWORKS } from './sampleApp';

const page = chromePage({ 'report.pdf': samplePdf(REPORT) });
const { seen, open } = page;

const BUTTON = (name: string): string =>
  `[...document.querySelectorAll('button')].find((b) => (b.ariaLabel ?? b.textContent).trim() === ${JSON.stringify(name)})`;
const press = async (name: string): Promise<void> => {
  await seen(BUTTON(name), `${BUTTON(name)}.click()`);
};
const FIELD = (name: string): string => `document.querySelector('textarea[aria-label="${name}"]')`;
/** Writes into a field as a person would, and sends it with Ctrl and Enter. */
const write = (name: string, text: string): Promise<unknown> =>
  seen(
    `document.activeElement === ${FIELD(name)}`,
    `(() => {
      const field = ${FIELD(name)};
      field.value = ${JSON.stringify(text)};
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true, cancelable: true }));
    })()`,
  );
const LIST = `document.querySelector('section[aria-label="Comments"]').innerText`;
const PIN = `document.querySelector('[data-pin="one"]')`;

describe.each(FRAMEWORKS)('%s', (framework) => {
  test('the words of a comment are marked where the page paints them', async () => {
    await open(framework, 'file=report.pdf&comments');
    await seen(`${PAINTED(1)} && ${PIN}`, '1');
    const off = await page.view.evaluate<number[]>(`(() => {
      const mark = ${PIN}.previousElementSibling.getBoundingClientRect();
const words = document.createRange();
      words.selectNodeContents([...document.querySelectorAll('[data-page="1"] span')].find((s) => s.textContent === 'Quarterly report'));
      const box = words.getBoundingClientRect();
      return ['left', 'top', 'right', 'bottom'].map((side) => Math.abs(mark[side] - box[side]));
    })()`);
    // The line under the words is 2 pixels high
    expect(Math.max(...off)).toBeLessThan(2.5);
  }, 30_000);

  test('selected text gets a button beside it, and the comment on it is kept', async () => {
    await open(framework, 'file=report.pdf&comments');
    await seen(PAINTED(1), '1');
    await page.view.evaluate(`(() => {
      const node = [...document.querySelectorAll('[data-page="1"] span')].find((s) => s.textContent.startsWith('Orders grew')).firstChild;
      getSelection().setBaseAndExtent(node, 0, node, 11);
    })()`);
    await press('Comment');
    await write('New comment', 'By how much?');
    expect(
      await seen<{ page: number; quote: { text: string } }>(
        `window.threads.length === 3`,
        `window.threads[2].place`,
      ),
    ).toMatchObject({ page: 1, quote: { text: 'Orders grew' } });
    await seen(`${FIELD('New comment')} === null && ${LIST}.includes('By how much?')`, '1');
    await seen(`document.querySelector('[data-pin="new"]')`, '1');
  }, 30_000);

  test('the pages stay while a place is asked for', async () => {
    await open(framework, 'file=report.pdf&comments');
    await seen(`${PAINTED(1)} && ${PIN}`, `${PIN}.click()`);
    await press('Add a comment');
    await seen(BUTTON('Comment on page 1'), '1');
    await seen(`${PAINTED(1)} && ${PIN}`, '1');
  }, 30_000);

  test('a reply and a deletion, and the keyboard is never lost', async () => {
    await open(framework, 'file=report.pdf&comments');
    await seen(`${PAINTED(1)} && ${PIN}`, `${PIN}.click()`);
    await seen(FIELD('Reply'), `${FIELD('Reply')}.focus()`);
    await write('Reply', 'Yes, please');
    await seen(`${FIELD('Reply')}?.value === '' && ${LIST}.includes('Yes, please')`, '1');
    // The comment on the last page: the list brings the page into sight
    await press('Page 4');
    await seen(PAINTED(4), '1');
    await seen(
      `document.querySelector('[data-comment="far"] [aria-expanded="true"]')`,
      `[...document.querySelectorAll('[data-comment="far"] button')].find((b) => b.textContent === 'Delete').click()`,
    );
    await seen(
      `document.querySelector('dialog[open]')`,
      `[...document.querySelectorAll('dialog button')].at(-1).click()`,
    );
    await seen(`window.threads.length === 1`, '1');
    expect(
      await seen<string>(
        `document.querySelector('dialog[open]') === null`,
        `document.activeElement.ariaLabel`,
      ),
    ).toBe('Comments');
  }, 30_000);
});
