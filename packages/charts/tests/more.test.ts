/** The charts without an axis, and the lines at a number that matters. */
import { afterEach, describe, expect, test } from 'bun:test';

import { flush, setupDom } from '../../../tests/dom';
import { all, clear, draw, one } from '../../../tests/stage';
import { stepOf } from '../src/data';
import type { BarListItem, BarListProps, LineChartProps } from '../src/index';

setupDom();
const charts = await import('../src/index');

afterEach(clear);

const texts = (selector: string): string[] => all(selector).map((el) => el.textContent);
const styles = (selector: string): string[] =>
  all(selector).map((el) => el.getAttribute('style') ?? '');

describe('a donut chart', () => {
  const items = [
    { label: 'Online', value: 750 },
    { label: 'Store', value: 250, color: 'tomato' },
  ];
  test('is a ring of parts, with each number and its share beside it', () => {
    draw(charts.DonutChart, { label: 'Orders', items, totalLabel: 'orders' });
    expect(one('figure').getAttribute('aria-label')).toBe('Orders');
    expect(one('.soroe-ring').getAttribute('aria-hidden')).toBe('true');
    expect(texts('li')).toEqual(['Online 750 75%', 'Store 250 25%']);
    expect(texts('.soroe-middle span')).toEqual(['1,000', 'orders']);
    expect(styles('.soroe-part')).toEqual([
      'stroke-dasharray: 74.2 100; stroke-dashoffset: 0; --mark: var(--soroe-chart-1);',
      'stroke-dasharray: 24.2 100; stroke-dashoffset: -75; --mark: tomato;',
    ]);
  });
  test('what is no part draws nothing, and one part is a whole ring', () => {
    draw(charts.DonutChart, {
      label: 'Orders',
      total: 'All',
      items: [
        { label: 'Online', value: 10 },
        { label: 'Store', value: 0 },
        { label: 'Lost', value: -5 },
        { label: 'Unknown', value: Number.NaN },
      ],
    });
    expect(all('.soroe-part')).toHaveLength(1);
    expect(styles('.soroe-part')[0]).toContain('100 100');
    expect(texts('.soroe-share')).toEqual(['100%', '0%', '0%', '0%']);
    expect(one('.soroe-middle').textContent).toBe('All');
  });
  test('nothing at all is an empty ring', () => {
    draw(charts.DonutChart, { label: 'Orders', items: [] });
    expect(all('.soroe-part')).toHaveLength(0);
    expect(one('.soroe-middle').textContent).toBe('0');
  });
});

describe('a bar list', () => {
  const items: BarListItem[] = [
    { label: '/pricing', value: 400 },
    { label: '/docs', value: 100, color: 3 },
    { label: '/lost', value: -10 },
  ];
  const widths = () => styles('.soroe-bar').map((style) => /width: (?<w>[^;]+)/u.exec(style)?.[1]);
  test('compares with the largest, and writes every number', () => {
    draw<BarListProps>(charts.BarList, { label: 'Pages', items, color: 2 });
    expect(one('ul').getAttribute('aria-label')).toBe('Pages');
    expect(texts('li')).toEqual(['/pricing 400', '/docs 100', '/lost -10']);
    expect(widths()).toEqual(['100%', '25%', '0%']);
    expect(styles('.soroe-bar').map((style) => style.split('--mark: ')[1])).toEqual([
      'var(--soroe-chart-2);',
      'var(--soroe-chart-3);',
      'var(--soroe-chart-2);',
    ]);
  });
  test('or with `max`, and no bar is longer than its line', () => {
    draw(charts.BarList, { label: 'Pages', items, max: 200 });
    expect(widths()).toEqual(['100%', '50%', '0%']);
    draw(charts.BarList, { label: 'Pages', items: [{ label: 'None', value: 0 }] });
    expect(widths()).toEqual(['0%']);
  });
});

describe('a heatmap', () => {
  const heat = {
    label: 'Orders by day and hour',
    columns: ['9', '10', '11'],
    rows: [
      { label: 'Mon', values: [0, 5, 10] },
      { label: 'Tue', values: [null, 2] },
    ],
    rowLabel: 'Day',
  };
  test('has a field for each number, stronger for more, and a table of them all', () => {
    draw(charts.Heatmap, heat);
    expect(all('.soroe-field').map((el) => el.className)).toEqual([
      'soroe-field is-1',
      'soroe-field is-3',
      'soroe-field is-5 is-end',
      'soroe-field is-gap',
      'soroe-field is-1',
      'soroe-field is-gap is-end',
    ]);
    expect(texts('.soroe-tip')).toEqual([
      'Mon, 90',
      'Mon, 105',
      'Mon, 1110',
      'Tue, 9–',
      'Tue, 102',
      'Tue, 11–',
    ]);
    expect(one('.soroe-plot').getAttribute('aria-hidden')).toBe('true');
    expect(texts('thead th')).toEqual(['Day', '9', '10', '11']);
    expect(texts('tbody tr')).toEqual(['Mon0510', 'Tue2']);
    expect(one('.soroe-scale').textContent).toBe('010');
    expect(all('details')).toHaveLength(1);
  });
  test('`min` and `max` say where the colors begin and end, and `table` hides the link', () => {
    draw(charts.Heatmap, { ...heat, min: 0, max: 100, table: false });
    expect(all('.soroe-field.is-1')).toHaveLength(4);
    expect(all('details')).toHaveLength(0);
    expect(all('table')).toHaveLength(1);
  });
  test('without numbers it is empty fields', () => {
    draw(charts.Heatmap, { ...heat, rows: [{ label: 'Mon', values: [] }] });
    expect(all('.soroe-field.is-gap')).toHaveLength(3);
  });
  test('the steps are even, and numbers outside stay at the ends', () => {
    expect([0, 20, 21, 60, 100, 120, -5].map((value) => stepOf(value, 0, 100))).toEqual([
      1, 1, 2, 3, 5, 5, 1,
    ]);
    expect(stepOf(3, 3, 3)).toBe(5);
  });
});

describe('marks and broken lines', () => {
  const line: LineChartProps = {
    label: 'Sales',
    data: [
      { day: 'Mon', now: 40, before: 30 },
      { day: 'Tue', now: 50, before: 45 },
    ],
    x: 'day',
    series: [
      { key: 'now', label: 'This week' },
      { key: 'before', label: 'Last week', dashed: true },
    ],
  };
  test('a mark is a line that the axis reaches, and is read', () => {
    draw<LineChartProps>(charts.LineChart, {
      ...line,
      marks: [
        { value: 100, label: 'Goal' },
        { value: 20, label: 'Least', color: 8 },
      ],
    });
    expect(texts('.soroe-tick').at(-1)).toBe('100');
    expect(styles('.soroe-mark')).toEqual([
      'bottom: 100%;',
      'bottom: 20%; --mark: var(--soroe-chart-8);',
    ]);
    expect(texts('.soroe-chart > div.soroe-hidden')).toEqual(['Goal: 100', 'Least: 20']);
    draw(charts.BarChart, { ...line, marks: [{ value: 200, label: 'Goal' }] });
    expect(texts('.soroe-tick').at(-1)).toBe('200');
  });
  test('a mark that the ends leave out has no line, and one without a number is not there', () => {
    draw<LineChartProps>(charts.LineChart, {
      ...line,
      max: 60,
      marks: [
        { value: 40, label: 'Least' },
        { value: 100, label: 'Goal' },
        { value: Number.NaN, label: 'None' },
        { value: Number.POSITIVE_INFINITY, label: 'Endless' },
      ],
    });
    expect(texts('.soroe-mark')).toEqual(['Least']);
    expect(texts('.soroe-chart > div.soroe-hidden')).toEqual(['Least: 40', 'Goal: 100']);
  });
  test('a dashed series is broken in the plot and in the legend', () => {
    draw(charts.LineChart, line);
    expect(all('.soroe-line').map((el) => el.getAttribute('class'))).toEqual([
      'soroe-line',
      'soroe-line is-dashed',
    ]);
    expect(all('li .soroe-key').map((el) => el.className)).toEqual([
      'soroe-key is-line',
      'soroe-key is-line is-dashed',
    ]);
  });
});

describe('numbers that are on their way, or did not come', () => {
  const grid = { columns: ['8', '9'], rows: [{ label: 'Mon', values: [1, 2] }] };
  const items = [{ label: 'Online', value: 1 }];
  const kinds = [
    ['DonutChart', charts.DonutChart, { items }, { items: [] }, 'figure'],
    ['BarList', charts.BarList, { items }, { items: [] }, '.soroe-list'],
    ['Heatmap', charts.Heatmap, grid, { ...grid, rows: [] }, 'figure'],
  ] as const;
  test.each(kinds)(
    '%s: with none yet, the words take its place',
    async (_, Chart, __, none, root) => {
      const props = { label: 'Orders', ...none, empty: 'No orders yet' };
      const show = (more: object): void => draw(Chart as never, { ...props, ...more } as never);
      show({ loading: true });
      expect(one(root).getAttribute('aria-busy')).toBe('true');
      expect(one(root).textContent).toBe('Loading');
      let tries = 0;
      show({ loading: true, error: 'No orders came.', onRetry: () => (tries += 1) });
      expect(one(root).hasAttribute('aria-busy')).toBe(false);
      expect(one('[role="status"]').textContent).toBe('No orders came.');
      one('button').focus();
      one('button').click();
      expect(tries).toBe(1);
      show({});
      expect(one(root).textContent).toBe('No orders yet');
      // The button is gone. The focus is not
      await flush(0);
      expect(document.activeElement).not.toBe(document.body);
    },
  );
  test.each(kinds)(
    '%s: what is there stays, and the words are below',
    (_, Chart, some, __, root) => {
      const props = { label: 'Orders', ...some, empty: 'No orders yet' };
      const show = (more: object): void => draw(Chart as never, { ...props, ...more } as never);
      show({});
      const before = one(root).innerHTML;
      show({ loading: 'Loading the orders' });
      expect(one(root).lastElementChild?.textContent).toBe('Loading the orders');
      one(root).lastElementChild?.remove();
      expect(one(root).innerHTML).toBe(before);
      clear();
    },
  );
});
