/** The buttons of the Elements panel: what they say in each room, and what a choice does (happy-dom). */
import { afterEach, beforeAll, expect, test } from 'bun:test';

import type { Bar, BarProps } from '../../../../src/ui/addons/devtools/elements/bar';
import { flush, setupDom } from '../../../support/dom';
import { all, clear, draw, one } from '../../../support/stage';

setupDom('<div id="app"></div>');

// After the page is there
let component: typeof Bar;
beforeAll(async () => {
  ({ Bar: component } = await import('../../../../src/ui/addons/devtools/elements/bar'));
});
afterEach(clear);

let done: unknown[][] = [];
const note =
  (what: string) =>
  (value: unknown): void => {
    done.push([what, value]);
  };
const drawBar = (more: Partial<BarProps> = {}): void => {
  done = [];
  draw<BarProps>(component, {
    selected: { node: 'n1', name: 'div.a', size: '10 × 20', variables: [], rules: [] },
    follows: false,
    follow: note('follow'),
    tip: '500',
    setTip: note('tip'),
    inSight: ['html'],
    isNarrow: false,
    layout: 'auto',
    setLayout: note('layout'),
    toggle: note('toggle'),
    act: note('act'),
    ...more,
  });
};

/** Opens a select of the bar, and gives what there is to choose. */
const open = async (tool: string): Promise<HTMLElement[]> => {
  one(`[data-tool="${tool}"]`).click();
  await flush();
  return [...document.querySelectorAll<HTMLElement>('[role="option"]')];
};
const choose = async (tool: string, title: string): Promise<string[]> => {
  const options = await open(tool);
  options.find((el) => el.textContent === title)?.click();
  await flush();
  return options.map((el) => el.textContent);
};

test('the selects say each choice in words, and tell the one that was made', async () => {
  drawBar();
  expect(await choose('Description at the pointer', 'At once')).toEqual([
    'Hidden',
    'At once',
    'After 0.5 s',
    'After 1 s',
    'After 2 s',
  ]);
  expect(await choose('Layout of the panel', 'In columns')).toEqual([
    'By the room there is',
    'In columns',
    'Above each other',
  ]);
  expect(done).toEqual([
    ['tip', '0'],
    ['layout', 'columns'],
  ]);
});

test.each([
  [false, ['Inspect', 'HTML', 'Active CSS', 'All CSS'], 3],
  // The words of Inspect give way, and the pictures of the views
  [true, ['', 'HTML', 'Active CSS', 'All CSS'], 0],
])('with little room (%p) every button still has its name', (isNarrow, words, pictures) => {
  drawBar({ isNarrow });
  const buttons = all('button[aria-pressed]');
  expect(buttons.map((el) => el.textContent.trim())).toEqual(words);
  expect(all('[role="group"] svg')).toHaveLength(pictures);
  expect(buttons[0]?.getAttribute('aria-label')).toBe('Inspect');
  // No two views say the same of themselves
  expect(new Set(all('[role="group"] button').map(({ title }) => title)).size).toBe(3);
});

test('an element that follows the pointer can be kept, and only a kept one edited', () => {
  const edit = '[aria-label="Edit the HTML of div.a"]';
  drawBar({ follows: true });
  expect(one('div').textContent).toContain('Click to keep this element');
  expect(all(edit)).toEqual([]);
  drawBar();
  expect(one('div').textContent).not.toContain('Click to keep this element');
  one(edit).click();
  expect(done).toEqual([['act', { type: 'readHtml', node: 'n1' }]]);
});
