/** The charts as they are drawn from src/: what is on the page, where the marks are, what is read. */
import { afterEach, describe, expect, test } from 'bun:test';

import { flush, setupDom } from '../../../tests/dom';
import { all, clear, draw, one } from '../../../tests/stage';
import { jsx } from '../../../vendor/preact';

setupDom();
const charts = await import('../src/index');
const ui = await import('../../ui/jsx/index');
const { StyleTag } = await import('../src/styleTag');

afterEach(clear);

const MONTHS = [
  { month: 'Jan', orders: 420, returns: 31 },
  { month: 'Feb', orders: 380, returns: 24 },
  { month: 'Mar', orders: 510, returns: null },
  { month: 'Apr', orders: 1560, returns: 38 },
];
const ORDERS = { key: 'orders', label: 'Orders' };
const RETURNS = { key: 'returns', label: 'Returns' };
const BOTH = [ORDERS, RETURNS];
const bar = { label: 'Orders by month', data: MONTHS, x: 'month', series: [ORDERS] };

const styles = (selector: string): string[] =>
  all(selector).map((el) => el.getAttribute('style') ?? '');
const texts = (selector: string): string[] => all(selector).map((el) => el.textContent);

describe('a bar chart', () => {
  test('is a figure with a name, an axis, a group for each row and a table of all numbers', () => {
    draw(charts.BarChart, { ...bar, xLabel: 'Month' });
    const figure = one('figure');
    expect(figure.getAttribute('aria-label')).toBe('Orders by month');
    expect(figure.getAttribute('style')).toContain('--plot-height: 200px');
    // One series needs no legend
    expect(all('ul')).toHaveLength(0);
    expect(texts('.soroe-tick')).toEqual(['0', '500', '1,000', '1,500', '2,000']);
    expect(texts('.soroe-name')).toEqual(['Jan', 'Feb', 'Mar', 'Apr']);
    // The plot is for the eye; the table is what is read
    expect(one('.soroe-body').getAttribute('aria-hidden')).toBe('true');
    expect(one('summary').textContent).toBe('Data table');
    expect(one('caption').textContent).toBe('Orders by month');
    expect(texts('thead th')).toEqual(['Month', 'Orders']);
    expect(texts('tbody tr')).toEqual(['Jan420', 'Feb380', 'Mar510', 'Apr1,560']);
    expect(one('[role="region"]').getAttribute('tabindex')).toBe('0');
  });

  test('a bar goes from zero to its number, and has its round end there', () => {
    draw(charts.BarChart, {
      ...bar,
      data: [
        { month: 'Jan', orders: 100 },
        { month: 'Feb', orders: -100 },
        { month: 'Mar', orders: 0 },
        { month: 'Apr' },
      ],
    });
    // The axis is -100 to 100
    expect(styles('.soroe-bar')).toEqual([
      'bottom: 50%; height: 50%; --mark: var(--soroe-chart-1);',
      'bottom: 0%; height: 50%; --mark: var(--soroe-chart-1);',
    ]);
    expect(all('.soroe-bar').map((el) => el.className)).toEqual([
      'soroe-bar is-up',
      'soroe-bar is-down',
    ]);
    // A row without a number keeps its place
    expect(all('.soroe-column')).toHaveLength(4);
    expect(texts('.soroe-tip-value')).toEqual(['100', '-100', '0', '–']);
  });

  test('two series stand side by side, with a legend that names them', () => {
    draw(charts.BarChart, { ...bar, series: [ORDERS, { ...RETURNS, color: 'tomato' }] });
    expect(texts('li')).toEqual(['Orders', 'Returns']);
    expect(styles('li .soroe-key')).toEqual(['--mark: var(--soroe-chart-1);', '--mark: tomato;']);
    expect(
      all('.soroe-column').map((column) => column.querySelectorAll('.soroe-slot').length),
    ).toEqual([2, 2, 2, 2]);
    // Mar has no returns: its place is empty, and the table has an empty cell
    expect(
      all('.soroe-column').map((column) => column.querySelectorAll('.soroe-bar').length),
    ).toEqual([2, 2, 1, 2]);
    expect(texts('tbody tr')[2]).toBe('Mar510');
    expect(all('tbody tr')[2]?.querySelectorAll('td')).toHaveLength(2);
    expect(one('thead td').textContent).toBe('');
    // The second half of the rows shows its numbers towards the middle
    expect(all('.soroe-column').map((column) => column.classList.contains('is-end'))).toEqual([
      false,
      false,
      true,
      true,
    ]);
  });

  test('stacked, the parts of a row are one bar with a gap between them, round at the far end only', () => {
    draw(charts.BarChart, {
      ...bar,
      stacked: true,
      legend: false,
      data: [{ month: 'Jan', a: 40, b: 60, c: 0, d: -100 }],
      series: ['a', 'b', 'c', 'd'].map((key) => ({ key, label: key.toUpperCase() })),
    });
    expect(all('ul')).toHaveLength(0);
    expect(all('.soroe-slot')).toHaveLength(1);
    // The axis is -100 to 100; a part of zero draws nothing
    expect(styles('.soroe-bar').map((style) => style.split(' --')[0])).toEqual([
      'bottom: 50%; height: 20%;',
      'bottom: calc(70% + 2px); height: calc(30% - 2px);',
      'bottom: 0%; height: 50%;',
    ]);
    expect(all('.soroe-bar').map((el) => el.className)).toEqual([
      'soroe-bar',
      'soroe-bar is-up',
      'soroe-bar is-down',
    ]);
    expect(styles('.soroe-bar').map((style) => style.split('--mark: ')[1])).toEqual([
      'var(--soroe-chart-1);',
      'var(--soroe-chart-2);',
      'var(--soroe-chart-4);',
    ]);
  });

  test('without the link, the table is still there for screen readers', () => {
    draw(charts.BarChart, { ...bar, table: false, height: 120, className: 'wide' });
    expect(all('details')).toHaveLength(0);
    expect(one('table').parentElement?.className).toBe('soroe-hidden');
    expect(one('figure').className).toBe('soroe-chart wide');
    expect(one('figure').getAttribute('style')).toContain('120px');
  });

  test('numbers and words follow the provider, the chart’s own locale and its own words', () => {
    const inGerman = (props: object) =>
      jsx(ui.UiProvider, { locale: 'de-DE', children: jsx(charts.BarChart, { ...bar, ...props }) });
    draw(() => inGerman({}), {});
    expect(texts('.soroe-tick').at(-1)).toBe('2.000');
    expect(texts('tbody td').at(-1)).toBe('1.560');
    draw(() => inGerman({ locale: 'ja-JP', format: { style: 'currency', currency: 'JPY' } }), {});
    expect(texts('tbody td').at(-1)).toBe('￥1,560');
    expect(one('summary').textContent).toBe('データの表');
    draw(() => inGerman({ tableLabel: 'Zahlen' }), {});
    expect(one('summary').textContent).toBe('Zahlen');
  });

  test('Escape puts the numbers away while the pointer is on the chart, until it leaves', async () => {
    draw(charts.BarChart, bar);
    await flush(80); // it starts listening in an effect
    const figure = one('figure');
    const press = (key: string): boolean =>
      document.dispatchEvent(new KeyboardEvent('keydown', { key }));
    press('Escape');
    expect(figure.classList.contains('is-quiet')).toBe(false); // the pointer is elsewhere
    Object.defineProperty(figure, 'matches', {
      value: (selector: string) => selector === ':hover',
    });
    press('Enter');
    expect(figure.classList.contains('is-quiet')).toBe(false);
    press('Escape');
    expect(figure.classList.contains('is-quiet')).toBe(true);
    figure.dispatchEvent(new Event('pointerleave'));
    expect(figure.classList.contains('is-quiet')).toBe(false);
    // Gone from the page, it listens no more
    clear();
    await flush(80);
    press('Escape');
    expect(figure.classList.contains('is-quiet')).toBe(false);
  });
});

describe('a line chart', () => {
  test('draws one stroke for each series through the middle of the columns, with a gap where a number is missing', () => {
    draw(charts.LineChart, { ...bar, series: BOTH });
    expect(one('svg').getAttribute('viewBox')).toBe('0 0 100 100');
    expect(one('svg').getAttribute('preserveAspectRatio')).toBe('none');
    // The axis is 0 to 2,000
    expect(all('path').map((path) => path.getAttribute('d'))).toEqual([
      'M12.5 79L37.5 81L62.5 74.5L87.5 22',
      'M12.5 98.45L37.5 98.8M87.5 98.1',
    ]);
    expect(styles('g')).toEqual(['--mark: var(--soroe-chart-1);', '--mark: var(--soroe-chart-2);']);
    expect(all('.soroe-key').every((key) => key.classList.contains('is-line'))).toBe(true);
    expect(all('.soroe-column').every((column) => column.classList.contains('has-line'))).toBe(
      true,
    );
    // A point for each number, for the hover; the one between two gaps always shows
    expect(
      all('.soroe-column').map((column) => column.querySelectorAll('.soroe-dot').length),
    ).toEqual([2, 2, 1, 2]);
    expect(all('.soroe-dot.is-alone').map((dot) => dot.getAttribute('style'))).toEqual([
      'bottom: 1.9%; --mark: var(--soroe-chart-2);',
    ]);
    expect(texts('.soroe-tip')[2]).toBe('MarOrders510Returns–');
  });

  test('with an area, each stroke has a light shape down to zero', () => {
    draw(charts.LineChart, { ...bar, area: true, min: -1000 });
    // The axis is -1,000 to 2,000: zero is a third up
    expect(all('path').map((path) => [path.getAttribute('class'), path.getAttribute('d')])).toEqual(
      [
        ['soroe-area', 'M12.5 66.67L12.5 52.67L37.5 54L62.5 49.67L87.5 14.67L87.5 66.67Z'],
        ['soroe-line', 'M12.5 52.67L37.5 54L62.5 49.67L87.5 14.67'],
      ],
    );
  });
});

describe('a sparkline', () => {
  test('is one picture with a name, from its smallest number to its largest, with a dot at the last', () => {
    draw(charts.Sparkline, { label: 'Orders: up', values: [10, 20, null, 15], className: 'wide' });
    const picture = one('[role="img"]');
    expect(picture.getAttribute('aria-label')).toBe('Orders: up');
    expect(picture.className).toBe('soroe-sparkline wide');
    expect(picture.getAttribute('style')).toBe('--mark: var(--soroe-chart-1);');
    expect(one('svg').getAttribute('aria-hidden')).toBe('true');
    expect(all('path').map((path) => path.getAttribute('d'))).toEqual(['M0 100L33.33 0M100 50']);
    expect(one('.soroe-sparkline-end').getAttribute('style')).toBe('left: 100%; bottom: 50%;');
  });

  test('numbers that are all the same are a line through the middle; none are no line', () => {
    draw(charts.Sparkline, { label: 'Flat', values: [7, 7, 7], area: true, color: 3 as const });
    expect(all('path').map((path) => path.getAttribute('d'))).toEqual([
      'M0 100L0 50L50 50L100 50L100 100Z',
      'M0 50L50 50L100 50',
    ]);
    expect(one('[role="img"]').getAttribute('style')).toContain('var(--soroe-chart-3)');
    draw(charts.Sparkline, { label: 'One', values: [7] });
    expect(one('.soroe-sparkline-end').getAttribute('style')).toBe('left: 50%; bottom: 50%;');
    draw(charts.Sparkline, { label: 'None', values: [null] });
    expect(all('path').map((path) => path.getAttribute('d'))).toEqual(['']);
    expect(all('.soroe-sparkline-end')).toHaveLength(0);
  });
});

test('where a bundler brings the styles, `ChartStyles` draws nothing', () => {
  draw(charts.ChartStyles, { nonce: 'abc' });
  expect(all('style')).toHaveLength(0);
});

test('where the build put the CSS in, it is written once, with the nonce', () => {
  draw(StyleTag, { text: '.soroe-chart-figure{margin:0}', nonce: 'abc' });
  expect(one('style').textContent).toBe('.soroe-chart-figure{margin:0}');
  expect(one('style').getAttribute('nonce')).toBe('abc');
});

describe('numbers that are on their way, or did not come', () => {
  const none = { ...bar, data: [] };
  test('with no rows, the words take the place of the plot, as high as it', () => {
    draw(charts.BarChart, { ...none, loading: true, height: 120, empty: 'No orders yet' });
    expect(one('figure').getAttribute('aria-busy')).toBe('true');
    expect(one('figure').getAttribute('aria-label')).toBe('Orders by month');
    expect(one('figure').getAttribute('style')).toContain('--plot-height: 120px');
    expect(one('.soroe-none').textContent).toBe('Loading');
    expect(all('.soroe-body, table')).toEqual([]);
    draw(charts.LineChart, { ...none, loading: 'Loading the orders' });
    expect(one('[role="status"]').textContent).toBe('Loading the orders');
  });
  test('an error counts before loading, with a way to try again', () => {
    let tries = 0;
    const onRetry = (): void => void (tries += 1);
    draw(charts.LineChart, { ...none, loading: true, error: 'No orders came.', onRetry });
    expect(one('figure').hasAttribute('aria-busy')).toBe(false);
    expect(one('[role="status"]').textContent).toBe('No orders came.');
    one('button').click();
    expect(tries).toBe(1);
  });
  test('`empty` shows only when nothing is loading and nothing failed', () => {
    draw(charts.BarChart, { ...none, empty: 'No orders yet' });
    expect(one('.soroe-none').textContent).toBe('No orders yet');
    draw(charts.BarChart, { ...bar, empty: 'No orders yet' });
    expect(all('.soroe-none')).toEqual([]);
  });
  test('with rows, the plot stays and the words are below it', () => {
    draw(charts.BarChart, { ...bar, loading: true });
    expect(texts('.soroe-name')).toHaveLength(4);
    expect(one('figure').lastElementChild?.textContent).toBe('Loading');
    draw(charts.BarChart, { ...bar, error: 'Not all came.' });
    expect(texts('.soroe-name')).toHaveLength(4);
    expect(one('figure').lastElementChild?.textContent).toBe('Not all came.');
  });
});
