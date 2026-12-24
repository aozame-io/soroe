/** The scatter chart: where its points are, how one is chosen, and what is read. */
import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';

import { setupDom, waitFor } from '../../../tests/dom';
import { all, clear, draw, one } from '../../../tests/stage';
import type { ScatterChartProps } from '../src/index';
import { nearestOf, plottedOf, pointAxisOf, rowsOf } from '../src/points';
import { logScaleOf, placeOf } from '../src/scale';

setupDom();
const { ScatterChart } = await import('../src/index');

const PULLS = [
  { id: 7, name: '#7', lines: 10, hours: 1, kind: 'fix' },
  { id: 8, name: '#8', lines: 100, hours: 10, kind: 'feature' },
  { id: 9, name: '#9', lines: 1000, hours: 100, kind: 'feature' },
  { id: 10, name: '#10', lines: 0, hours: 5, kind: 'fix' },
  { id: 11, name: '#11', lines: 50, hours: null, kind: 'fix' },
  { id: 12, name: '#12', lines: 50, hours: 5, kind: 'chore' },
];
const base: ScatterChartProps = {
  label: 'Pull requests',
  data: PULLS,
  name: 'name',
  x: { key: 'lines', label: 'Lines', log: true },
  y: { key: 'hours', label: 'Hours', log: true },
  group: 'kind',
  series: [
    { key: 'feature', label: 'Feature' },
    { key: 'fix', label: 'Fix' },
  ],
};

const texts = (selector: string): string[] => all(selector).map((el) => el.textContent);
const places = (selector: string): (string | null)[][] =>
  all(selector).map((el) => ['cx', 'cy', 'r'].map((name) => el.getAttribute(name)));

/** Draws the chart and waits until it can be used; its plot is 200 × 100 pixels. */
async function live(props: Partial<ScatterChartProps> = {}): Promise<HTMLElement> {
  draw(ScatterChart, { ...base, ...props });
  await waitFor(() => all('[role="listbox"]').length === 1);
  return one('[role="listbox"]');
}
const pointer = (type: string, x: number, y: number, pointerType = 'mouse'): PointerEvent =>
  new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerType });
const press = (key: string, more: KeyboardEventInit = {}): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more });
  one('[role="listbox"]').dispatchEvent(event);
  return event;
};
const tipIs = (name: string): Promise<void> =>
  waitFor(() => (texts('.soroe-tip-name')[0] ?? '') === name);

beforeEach(() => {
  spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 0, 200, 100),
  );
});
afterEach(clear);

describe('a scatter chart', () => {
  test('puts each point at its two numbers, a dot or a ring by its series', () => {
    draw(ScatterChart, base);
    expect(one('figure').getAttribute('style')).toContain('--plot-height: 240px');
    // Both axes are logarithmic: a point without a place on one of them is in the table only
    expect(places('.soroe-points circle')).toEqual([
      ['50%', '50%', '4'],
      ['100%', '0%', '4'],
      ['0%', '100%', '4'],
    ]);
    expect(all('.soroe-points').map((el) => el.getAttribute('class'))).toEqual([
      'soroe-points',
      'soroe-points is-ring',
      'soroe-points',
      'soroe-points is-ring',
    ]);
    expect(texts('li')).toEqual(['Feature', 'Fix']);
    expect(texts('.soroe-number')).toEqual(['10', '20', '50', '100', '200', '500', '1,000']);
  });

  test('has every row of its series in the table, also those without a place', () => {
    draw(ScatterChart, { ...base, nameLabel: 'Pull request', locale: 'ja' });
    expect(texts('thead th')).toEqual(['Pull request', 'Lines', 'Hours', '種類']);
    expect(texts('tbody tr')).toEqual([
      '#7101Fix',
      '#810010Feature',
      '#91,000100Feature',
      '#1005Fix',
      '#1150Fix',
    ]);
  });

  test('a highlight is larger, on top, and said in the legend and the table', () => {
    draw(ScatterChart, {
      ...base,
      highlight: { label: 'Slow', when: (row) => Number(row['hours']) >= 100 },
      marks: [
        { value: 24, label: 'Goal' },
        { value: 5000, label: 'Far' },
      ],
      y: { key: 'hours', label: 'Hours', log: true, max: 100 },
    });
    expect(texts('li')).toEqual(['Feature', 'Fix', 'Slow']);
    expect(places('.soroe-points circle').at(-1)).toEqual(['100%', '0%', '6.5']);
    expect(texts('tbody tr')[2]).toBe('#91,000100Feature✓');
    // A mark outside the axis has no line, and is said all the same
    expect(texts('.soroe-mark')).toEqual(['Goal']);
    expect(texts('figure > .soroe-hidden')).toEqual(['Goal: 24', 'Far: 5,000']);
  });

  test('without `series` every kind is one; without `group` there is one series and no legend', () => {
    draw(ScatterChart, {
      label: 'All',
      data: PULLS,
      name: 'name',
      x: base.x,
      y: base.y,
      group: 'kind',
    });
    expect(texts('li')).toEqual(['fix', 'feature', 'chore']);
    draw(ScatterChart, {
      label: 'All',
      data: PULLS,
      name: 'name',
      x: { key: 'lines', label: 'Lines' },
      y: { key: 'hours', label: 'Hours' },
      groupLabel: 'Kind',
    });
    expect(all('ul')).toHaveLength(0);
    expect(all('.soroe-points circle')).toHaveLength(5);
    expect(texts('thead th')).toEqual(['Lines', 'Hours']);
  });

  test('says what it is waiting for, or that there is nothing', () => {
    draw(ScatterChart, { ...base, data: [], loading: 'Loading the pull requests' });
    expect(one('figure').getAttribute('aria-busy')).toBe('true');
    expect(one('.soroe-none').textContent).toContain('Loading the pull requests');
    draw(ScatterChart, { ...base, data: [], empty: 'None yet' });
    expect(one('.soroe-none').textContent).toBe('None yet');
    // Nothing to say either: the empty axes, and no list to go to
    draw(ScatterChart, { ...base, data: [] });
    expect(all('.soroe-points circle')).toHaveLength(0);
    expect(all('[role="listbox"]')).toHaveLength(0);
  });
});

describe('choosing a point', () => {
  test('with the keys: each says the point, and Escape lets it go', async () => {
    const chosen: (string | null)[] = [];
    const list = await live({ onSelect: (id) => void chosen.push(id) });
    expect(list.getAttribute('aria-activedescendant')).toBe(one('[role="option"]').id);
    expect(one('[role="option"]').getAttribute('aria-selected')).toBe('false');
    // Faster than the chart is drawn, each goes on from the one before
    expect(press('ArrowRight').defaultPrevented).toBe(true);
    press('ArrowRight');
    await tipIs('#8');
    const option = one('[role="option"]');
    expect(option.textContent).toBe('#8, Lines: 100, Hours: 10, Feature');
    expect(
      ['selected', 'posinset', 'setsize'].map((n) => option.getAttribute(`aria-${n}`)),
    ).toEqual(['true', '2', '3']);
    press('End');
    // At the end it stays, and nobody is told again
    press('ArrowUp');
    press('Home');
    press('ArrowDown');
    expect(chosen).toEqual(['7', '8', '9', '7']);
    // Other keys are left to the page
    expect(press('ArrowRight', { altKey: true }).defaultPrevented).toBe(false);
    expect(press('a').defaultPrevented).toBe(false);
    expect(press('Escape').defaultPrevented).toBe(true);
    await waitFor(() => all('.soroe-tip').length === 0);
    // With no point chosen, Escape is for the dialog around the chart
    expect(press('Escape').defaultPrevented).toBe(false);
    expect(chosen.at(-1)).toBeNull();
  });

  test('goes on from the last key also when the app is slow to say which point is chosen', async () => {
    const chosen: (string | null)[] = [];
    await live({ selected: '7', onSelect: (id) => void chosen.push(id) });
    press('ArrowRight');
    await tipIs('#7');
    press('ArrowRight');
    expect(chosen).toEqual(['8', '9']);
    // An app that did not follow the choice has the last word
    await Bun.sleep(450);
    press('ArrowRight');
    expect(chosen).toEqual(['8', '9', '8']);
  });

  test('a mouse has to be near a point, a finger means the nearest', async () => {
    const chosen: unknown[] = [];
    const list = await live({ onSelect: (id, row) => void chosen.push([id, row?.['name']]) });
    list.dispatchEvent(pointer('click', 110, 55));
    list.dispatchEvent(pointer('click', 150, 50));
    list.dispatchEvent(pointer('pointerdown', 150, 20, 'touch'));
    list.dispatchEvent(pointer('click', 150, 20, 'touch'));
    // The same again lets it go
    list.dispatchEvent(pointer('click', 150, 20, 'touch'));
    expect(chosen).toEqual([
      ['8', '#8'],
      [null, undefined],
      ['9', '#9'],
      [null, undefined],
    ]);
  });

  test('the pointer shows a point without choosing it, until Escape or until it leaves', async () => {
    const list = await live({ selected: '7' });
    await tipIs('#7');
    expect(all('.soroe-ring')).toHaveLength(1);
    list.dispatchEvent(pointer('pointermove', 100, 50));
    await tipIs('#8');
    expect(all('.soroe-ring').map((el) => el.className)).toEqual([
      'soroe-ring is-chosen',
      'soroe-ring',
    ]);
    // The effect that listens comes after the drawing
    await waitFor(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      return texts('.soroe-tip-name')[0] === '#7';
    });
    list.dispatchEvent(pointer('pointermove', 100, 50));
    await tipIs('#8');
    list.dispatchEvent(pointer('pointerleave', 300, 50));
    await tipIs('#7');
    // A finger that scrolls the page shows nothing
    list.dispatchEvent(pointer('pointermove', 100, 50, 'touch'));
    // The app says which one is chosen, and here it does not change its mind
    list.dispatchEvent(pointer('click', 100, 50));
    draw(ScatterChart, { ...base, selected: '7', label: 'Again' });
    await waitFor(() => one('[role="listbox"]').getAttribute('aria-label') === 'Again');
    expect(texts('.soroe-tip-name')).toEqual(['#7']);
  });
});

describe('the points before they are drawn', () => {
  test('a logarithmic axis has its lines at powers of ten, and more of them when it is short', () => {
    expect(logScaleOf(3, 700).ticks).toEqual([1, 10, 100, 1000]);
    expect(logScaleOf(12, 90).ticks).toEqual([10, 20, 50, 100]);
    expect(logScaleOf(1, 1e10).ticks).toEqual([1, 100, 10_000, 1e6, 1e8, 1e10]);
    expect(logScaleOf(0, -3).ticks).toEqual([1, 2, 5, 10]);
    expect(placeOf(logScaleOf(1, 100), 10)).toBe(50);
    expect(placeOf(logScaleOf(1, 100), 0)).toBe(0);
  });

  test('an axis goes around the numbers; its own ends win, unless they have no place on it', () => {
    expect(pointAxisOf([220, null, 280], {}).ticks).toEqual([220, 240, 260, 280]);
    expect(pointAxisOf([220, 280], { min: 0 }).min).toBe(0);
    expect(pointAxisOf([], {}).ticks).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
    expect(pointAxisOf([0, 20, 40], { log: true, min: 0 }).ticks).toEqual([20, 50]);
  });

  test('a row without an id goes by its place; the point on top is the nearest of equals', () => {
    const rows = rowsOf(
      [
        { x: 1, y: 1 },
        { x: 1, y: 1 },
        { id: 'c', x: 9, y: 9 },
      ],
      {
        id: 'id',
        name: 'name',
        x: 'x',
        y: 'y',
        group: undefined,
        series: [{ key: '' }],
        isHighlighted: () => false,
      },
    );
    expect(rows.map(({ id }) => id)).toEqual(['0', '1', 'c']);
    const axis = pointAxisOf([0, 5], { max: 5 });
    const points = plottedOf(rows, axis, axis);
    expect(points.map(({ id }) => id)).toEqual(['0', '1']);
    const spot = { width: 100, height: 100, x: 20, y: 80 };
    expect(nearestOf(points, spot, 5)?.id).toBe('1');
    expect(nearestOf(points, { ...spot, x: 60 }, 5)).toBeUndefined();
  });
});
