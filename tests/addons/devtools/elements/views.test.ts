/** What the Elements panel shows of its three views, and how they lie (happy-dom). */
import { beforeAll, expect, test } from 'bun:test';

import { flush } from '../../../support/dom';
import { all, clear, draw } from '../../../support/stage';
import { manager, named, panel, press } from './panelStage';

// After the page of panelStage.ts is there
const load = async () => import('../../../../src/ui/addons/devtools/elements/views');
let views: Awaited<ReturnType<typeof load>>;
beforeAll(async () => {
  views = await load();
});

test.each([
  // One is one, whatever the room
  [1, 2000, 2000, 'one'],
  [2, 560, 100, 'columns'],
  [2, 559, 280, 'rows'],
  [2, 390, 279, 'one'],
  [3, 840, 100, 'columns'],
  [3, 839, 280, 'columns-rows'],
  [3, 559, 420, 'rows'],
  [3, 839, 279, 'one'],
] as const)('%d views in %d × %d are %s', (count, width, height, wanted) => {
  expect(views.arrange(count, width, height)).toBe(wanted);
});

test('a layout that was asked for goes before the room there is', () => {
  const { arrange } = views;
  expect(arrange(2, 380, 700, 'columns')).toBe('columns');
  expect(arrange(3, 380, 700, 'columns')).toBe('columns-rows');
  expect(arrange(3, 900, 100, 'columns')).toBe('columns');
  expect(arrange(2, 2000, 100, 'rows')).toBe('rows');
  expect(arrange(1, 380, 700, 'columns')).toBe('one');
});

test('one view always stays, and a view that was hidden for want of room comes up', () => {
  const { toggled, inSight } = views;
  expect(toggled(['html'], 'html', true)).toEqual(['html']);
  expect(toggled(['applied', 'html'], 'html', true)).toEqual(['applied']);
  expect(inSight(['rules', 'html'], 'rows')).toEqual(['html', 'rules']);
  expect(inSight(['applied', 'html'], 'one')).toEqual(['html']);
  // On a phone: the other one in its place, and both are there again in a wide window
  const next = toggled(['applied', 'html'], 'applied', false);
  expect(inSight(next, 'one')).toEqual(['applied']);
  expect(inSight(next, 'columns')).toEqual(['html', 'applied']);
});

const shown = (): (string | null)[] =>
  [...panel().querySelectorAll('section[aria-label]')]
    .map((el) => el.getAttribute('aria-label'))
    .filter((name) => name === 'HTML' || name === 'Active CSS' || name === 'All CSS');

test('the buttons choose the views, and the browser keeps the choice', async () => {
  expect(shown()).toEqual(['HTML', 'Active CSS']);
  await press('All CSS');
  await press('HTML');
  expect(shown()).toEqual(['Active CSS', 'All CSS']);
  expect(named('HTML').getAttribute('aria-pressed')).toBe('false');
  const { readKept } = await import('../../../../src/ui/addons/devtools/elements/kept');
  expect(readKept().panes).toEqual(['applied', 'rules']);
  await press('HTML');
  await press('All CSS');
});

test.each([
  // The edge between two that are beside each other stands upright
  ['columns', 3, ['vertical', 'vertical']],
  ['columns-rows', 3, ['vertical', 'horizontal']],
  ['rows', 3, ['horizontal', 'horizontal']],
  ['rows', 2, ['horizontal']],
  ['one', 1, []],
] as const)('as %s, %d views have the edges between them', async (arrangement, count, edges) => {
  const { Panes } = await import('../../../../src/ui/addons/devtools/elements/panes');
  const parts = views.PANES.slice(0, count).map((pane) => ({ pane, title: pane, content: pane }));
  draw(Panes, { parts, arrangement });
  const found = all('[role="separator"]').map((el) => el.getAttribute('aria-orientation'));
  expect(found).toEqual([...edges]);
  expect(all('section').map((el) => el.textContent)).toEqual(parts.map(({ pane }) => pane));
  clear();
});

test('when the description comes up is told to the canvas, also to one that is loaded anew', async () => {
  const { tell } = await import('./panelStage');
  const select = panel().querySelector<HTMLElement>('[aria-haspopup]');
  expect(select?.textContent).toContain('After 0.5 s');
  select?.click();
  const hidden = [
    ...document.querySelectorAll<HTMLElement>('[role="option"], [role="menuitemradio"]'),
  ].find((el) => el.textContent.includes('Hidden'));
  hidden?.click();
  await flush();
  expect(select?.textContent).toContain('Hidden');
  expect(manager.sent).toContainEqual(['tip', 'off']);
  manager.sent = [];
  await tell('storyRendered');
  expect(manager.sent).toContainEqual(['tip', 'off']);
});
