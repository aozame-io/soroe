/** Breadcrumbs that fold the levels in the middle, and a progress bar with its value in words. */
import { afterEach, describe, expect, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');

afterEach(clear);

const LEVELS = [
  { title: 'Home', href: '/' },
  { title: 'Docs', href: '/docs' },
  { title: 'Guide', href: '/docs/guide' },
  { title: 'Parts', href: '/docs/guide/parts' },
  { title: 'Install' },
] as const;
/** What shows in the row, with `…` for the button. */
const row = (): string[] =>
  all('ol > li').map((li) => (li.querySelector(':scope > button') === null ? li.textContent : '…'));

describe('breadcrumbs with more levels than `max`', () => {
  test('without `max`, or with room for all, every level shows', () => {
    draw(ui.Breadcrumbs, { label: 'Trail', items: LEVELS });
    expect(row()).toEqual(['Home', 'Docs', 'Guide', 'Parts', 'Install']);
    clear();
    draw(ui.Breadcrumbs, { label: 'Trail', items: LEVELS, max: 5 });
    expect(all('button')).toEqual([]);
  });
  test('the top and the last ones stay; those between go behind one button', () => {
    draw(ui.Breadcrumbs, { label: 'Trail', items: LEVELS, max: 3 });
    expect(row()).toEqual(['Home', '…', 'Parts', 'Install']);
    expect(all('[popover] a').map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
      ['Docs', '/docs'],
      ['Guide', '/docs/guide'],
    ]);
  });
  test('less than 2, or a part of a number, counts as the whole number of at least 2', () => {
    draw(ui.Breadcrumbs, { label: 'Trail', items: LEVELS, max: 0 });
    expect(row()).toEqual(['Home', '…', 'Install']);
    clear();
    draw(ui.Breadcrumbs, { label: 'Trail', items: LEVELS, max: 3.9 });
    expect(row()).toEqual(['Home', '…', 'Parts', 'Install']);
  });
  test('the button says how many it holds, opens the list by itself, and the list has its name', () => {
    draw(ui.Breadcrumbs, { label: 'Trail', items: LEVELS, max: 2 });
    const button = one('button');
    const list = one('[popover]');
    expect(button.getAttribute('aria-label')).toBe('3 more levels');
    expect([button.getAttribute('command'), button.getAttribute('commandfor')]).toEqual([
      'toggle-popover',
      list.id,
    ]);
    expect([list.getAttribute('popover'), list.getAttribute('aria-label')]).toEqual([
      'auto',
      '3 more levels',
    ]);
  });
  test('the name of the button can be given', () => {
    const moreLabel = (count: number): string => `${String(count)} hidden`;
    draw(ui.Breadcrumbs, { label: 'Trail', items: LEVELS, max: 3, moreLabel });
    expect(one('button').getAttribute('aria-label')).toBe('2 hidden');
  });
  test('the page itself is marked, also as the only level, and nothing is drawn for no levels', () => {
    draw(ui.Breadcrumbs, { label: 'Trail', items: LEVELS, max: 3 });
    expect(all('[aria-current="page"]').map((el) => el.textContent)).toEqual(['Install']);
    clear();
    draw(ui.Breadcrumbs, { label: 'Trail', items: [{ title: 'Home', href: '/' }], max: 2 });
    expect(one('a').getAttribute('aria-current')).toBe('page');
    clear();
    draw(ui.Breadcrumbs, { label: 'Trail', items: [], max: 2 });
    expect(all('li')).toEqual([]);
  });
  test('taken away, it lets go of the list', async () => {
    draw(ui.Breadcrumbs, { label: 'Trail', items: LEVELS, max: 3 });
    await flush(60);
    expect(clear).not.toThrow();
  });
});

describe('a progress bar with its value in words', () => {
  test('without `text` it is the bar alone, as before', () => {
    draw(ui.Progress, { label: 'Tests', value: 12, max: 30, className: 'mine' });
    expect(one('progress').className).toBe('soroe-progress mine');
    expect(one('progress').parentElement?.matches('.soroe-with-text')).toBe(false);
  });
  test('with it, the label and the words show over the bar, and the bar says both', () => {
    draw(ui.Progress, { label: 'Tests', value: 12, max: 30, text: '12 of 30', className: 'mine' });
    const words = one('.soroe-words');
    expect([words.getAttribute('aria-hidden'), words.textContent]).toEqual([
      'true',
      'Tests12 of 30',
    ]);
    const bar = one('progress') as HTMLProgressElement;
    expect([bar.getAttribute('aria-label'), bar.getAttribute('aria-valuetext')]).toEqual([
      'Tests',
      '12 of 30',
    ]);
    expect([bar.value, bar.max]).toEqual([12, 30]);
    expect(one('.soroe-with-text').classList.contains('mine')).toBe(true);
    expect(words.nextElementSibling).toBe(bar);
  });
});
