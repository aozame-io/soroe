/** The » button of the addon panel's tabs, with made-up sizes: happy-dom has no layout. */
import { beforeAll, expect, spyOn, test } from 'bun:test';

import { flush, setupDom } from '../../support/dom';
import { $, $$, bootManager, entry, key, managerConfigScript } from '../../support/managerBoot';

setupDom(managerConfigScript({ dev: false }));

const TABS = '[role="tab"][data-panel]';
const tab = (id: string): HTMLElement => $(`[role="tab"][data-panel="${id}"]`);
const ids = (els: HTMLElement[]): (string | undefined)[] => els.map((el) => el.dataset['panel']);
const inRow = (): (string | undefined)[] =>
  ids($$(TABS).filter((el) => !el.hasAttribute('hidden')));
const more = (): HTMLElement => $('button[title="More panels"]');
let room = 0;

beforeAll(async () => {
  await bootManager({ url: '/?path=/story/card--basic', entries: [entry('Card', 'Basic')] });
  Object.defineProperty($('.soroe-panel-tabs'), 'clientWidth', { get: () => room });
  $$(TABS).forEach((el) => {
    spyOn(el, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, 36));
  });
});

test('shows every tab, and no button, while there is room', async () => {
  room = 2000;
  tab('actions').click();
  await flush();
  expect(inRow()).toEqual(ids($$(TABS)));
  expect(more().hasAttribute('hidden')).toBe(true);
});

test('lists the tabs that do not fit, and brings the chosen one into the row', async () => {
  room = 230;
  tab('controls').click();
  await flush();
  expect(inRow()).toEqual(['controls', 'actions']);
  expect(more().hasAttribute('hidden')).toBe(false);

  more().click();
  const options = $$('[role="listbox"] [role="option"]');
  expect(options.map((el) => el.dataset['value'])).toEqual(
    ids($$(TABS).filter((el) => el.hasAttribute('hidden'))),
  );
  const last = options.at(-1);
  if (last === undefined) throw new Error('the list is empty');
  const id = last.dataset['value'] ?? '';
  last.focus();
  key('Enter', {}, last);
  await flush();
  expect(tab(id).getAttribute('aria-selected')).toBe('true');
  expect(inRow()).toEqual(['controls', id]);
  expect(document.querySelector('[role="listbox"]')).toBeNull();
});

test('the panel is the tab panel of the chosen tab (WCAG 4.1.2)', async () => {
  room = 2000;
  // oxlint-disable-next-line no-restricted-syntax -- 1 つずつ選ぶ
  for (const id of ['actions', 'controls']) {
    tab(id).click();
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await flush();
    const panel = $('[role="tabpanel"]');
    expect(tab(id).getAttribute('aria-controls')).toBe(panel.id);
    expect(panel.getAttribute('aria-labelledby')).toBe(tab(id).id);
    expect(tab(id).getAttribute('aria-selected')).toBe('true');
  }
  expect(new Set($$(TABS).map((el) => el.id)).size).toBe($$(TABS).length);
});
