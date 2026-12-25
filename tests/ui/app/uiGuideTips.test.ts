/** The words about a field or a button that the screen itself knows nothing of. */
import { afterEach, beforeEach, expect, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { all, clear, draw } from '../../stage';
import { setupGuides, shown } from './guideStage';

setupDom();
setupGuides();
const ui = await import('../../../packages/ui/jsx/index');

let page: HTMLElement;
const el = (selector: string): HTMLElement => {
  const found = page.querySelector<HTMLElement>(selector);
  if (found === null) throw new Error(`no ${selector}`);
  return found;
};
beforeEach(async () => {
  page = document.createElement('main');
  page.innerHTML = `
    <input id="code" aria-describedby="hint">
    <button id="send"><b>Send</b></button>
    <button id="other">Other</button>`;
  document.body.append(page);
  draw(ui.GuideTips, {
    tips: [
      { target: '##', text: 'Not a selector' },
      { target: '#code', text: 'Four digits' },
      { target: '#send', text: 'It goes out at once' },
    ],
  });
  await flush(60);
});
afterEach(() => {
  clear();
  page.remove();
});

const open = (): (string | null)[] =>
  all('[role="tooltip"]')
    .filter((tip) => shown.has(tip))
    .map((tip) => tip.textContent);
const point = (at: Element): boolean =>
  at.dispatchEvent(new Event('pointerover', { bubbles: true }));

test('the focus shows them at once, and the field keeps its own description', () => {
  el('#code').focus();
  expect(open()).toEqual(['Four digits']);
  const [, id = ''] = el('#code').getAttribute('aria-describedby')?.split(' ') ?? [];
  expect(document.querySelector(`[id="${id}"]`)?.textContent).toBe('Four digits');
  el('#other').focus();
  expect(open()).toEqual([]);
  expect(el('#code').getAttribute('aria-describedby')).toBe('hint');
});

test('the pointer shows them after a moment, and can go on to them', async () => {
  point(el('#send b'));
  expect(open()).toEqual([]);
  await flush(450);
  expect(open()).toEqual(['It goes out at once']);
  const tip = all('[role="tooltip"]')[2];
  if (tip === undefined) throw new Error('no tip');
  point(tip);
  await flush(200);
  expect(open()).toEqual(['It goes out at once']);
  point(el('#other'));
  await flush(200);
  expect(open()).toEqual([]);
  expect(el('#send').hasAttribute('aria-describedby')).toBe(false);
});

test('a pointer that leaves takes no words from the field with the focus', async () => {
  el('#code').focus();
  point(el('#other'));
  await flush(200);
  expect(open()).toEqual(['Four digits']);
});

test('Escape takes them away, and nothing else', () => {
  const escape = (): boolean =>
    el('#code').dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
  el('#code').focus();
  expect(escape()).toBe(false);
  expect(open()).toEqual([]);
  // The second one is for the page
  expect(escape()).toBe(true);
});

test('they are quiet while a guide runs', () => {
  page.insertAdjacentHTML('beforeend', '<div data-guide></div>');
  el('#code').focus();
  expect(open()).toEqual([]);
});
