/** What the components show of their state: to the eye with a class, to a screen reader with ARIA. */
import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test';

import { setupDom, waitFor } from '../dom';
import { all, clear, draw, named, one } from '../stage';

setupDom();
const ui = await import('../../packages/ui/jsx/index');
const drawings = await import('../../packages/icons/src/drawings');

afterEach(clear);

const attributes = (el: Element, ...names: string[]): (string | null)[] =>
  names.map((name) => el.getAttribute(name));
/** The icon in an element, as its name: what it draws is compared, not how. */
const shows = (el: Element, icon: 'check' | 'copy'): boolean =>
  [...el.querySelectorAll('svg path')].map((path) => path.getAttribute('d')).join('') ===
  drawings[icon];

describe('a person', () => {
  test('as letters it is one picture with a name, and only a large one is large', () => {
    draw(ui.Avatar, { name: 'Ada' });
    expect(attributes(one('span'), 'role', 'class')).toEqual(['img', 'soroe-avatar']);
    draw(ui.Avatar, { name: 'Ada', size: 'l' as const, isNamed: true });
    expect(attributes(one('span'), 'role', 'class')).toEqual([null, 'soroe-avatar is-l']);
  });
});

describe('something to copy', () => {
  test('the picture says that it is done, and the timer goes with the button', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.resolve() },
    });
    const [started, stopped] = [spyOn(globalThis, 'setTimeout'), spyOn(globalThis, 'clearTimeout')];
    draw(ui.CopyButton, { text: 'x', label: 'Copy', copiedLabel: 'Copied' });
    expect(shows(one('button'), 'copy')).toBe(true);
    one('button').click();
    await waitFor(() => shows(one('button'), 'check'));
    const own = (): unknown => {
      const at = started.mock.calls.findIndex(([, ms]) => ms === 3000);
      return started.mock.results[at]?.value;
    };
    await waitFor(() => own() !== undefined);
    clear();
    await waitFor(() => stopped.mock.calls.some(([timer]) => timer === own()));
    started.mockRestore();
    stopped.mockRestore();
  });
  test('code keeps its text, and a block of it is a part of the page with a name', () => {
    draw(ui.Code, { children: 'a < b' });
    expect(one('code').textContent).toBe('a < b');
    draw(ui.CodeBlock, { label: 'Install', children: 'bun i\nbun test' });
    expect(attributes(one('pre'), 'role', 'aria-label')).toEqual(['region', 'Install']);
    expect(one('pre code').textContent).toBe('bun i\nbun test');
  });
});

describe('a meter', () => {
  const meter = (props: Partial<Parameters<typeof ui.Meter>[0]>) => {
    draw(ui.Meter, { label: 'Disk', value: 0, max: 10, text: 'some', ...props });
    return one('rect').getAttribute('width');
  };
  test('fills as far as the value is between its ends', () => {
    expect(meter({ value: 5 })).toBe('50');
    expect(meter({ value: 15, min: 10, max: 30 })).toBe('25');
    expect(meter({ value: 99 })).toBe('100');
    expect(meter({ value: -1 })).toBe('0');
    expect(meter({ value: 3, min: 5, max: 5 })).toBe('0'); // nothing to fill
    expect(attributes(one('svg'), 'aria-valuenow', 'aria-valuemin', 'aria-valuemax')).toEqual([
      '5',
      '5',
      '5',
    ]);
  });
  test('has a color only when something is wrong, and its words are read once', () => {
    meter({});
    expect(one('div').className).toBe('soroe-meter');
    expect(one('span').getAttribute('aria-hidden')).toBe('true');
    expect(one('svg').getAttribute('aria-valuetext')).toBe('some');
    meter({ tone: 'danger' });
    expect(one('div').className).toBe('soroe-meter is-danger');
  });
});

describe('a slider', () => {
  const fill = (): (string | null)[] => attributes(one('[class*="fill"]'), 'x', 'width');
  const range = (value: readonly [number, number], min = 0, max = 100) => {
    const endLabels = ['From', 'To'] as const;
    draw(ui.RangeSlider, { label: 'Price', endLabels, value, min, max, onChange: mock() });
  };
  test('is filled up to its value, also when it does not begin at 0', () => {
    draw(ui.Slider, { value: 30, min: 20, max: 40, onChange: mock() });
    expect(fill()).toEqual(['0', '50']);
    expect(one('input').getAttribute('type')).toBe('range');
    draw(ui.Slider, { value: 200, onChange: mock() });
    expect(fill()).toEqual(['0', '100']);
    draw(ui.Slider, { value: 7, min: 5, max: 5, onChange: mock() });
    expect(fill()).toEqual(['0', '0']);
  });
  test('a range is filled between its ends', () => {
    range([25, 40], 20, 40);
    expect(fill()).toEqual(['25', '75']);
    expect(all('input').map((el) => el.getAttribute('type'))).toEqual(['range', 'range']);
  });
  test('the lower end can be taken back when both are at the far end', () => {
    const isOver = (): boolean[] => all('input').map((el) => el.classList.contains('is-over'));
    range([100, 100]);
    expect(isOver()).toEqual([true, false]);
    range([50, 90]);
    expect(isOver()).toEqual([false, false]);
    range([0, 0]);
    expect(isOver()).toEqual([false, false]);
  });
  test('the words beside it are not read again', () => {
    range([1, 2]);
    expect(one('[class*="value"]').getAttribute('aria-hidden')).toBe('true');
    expect(one('[class*="value"]').textContent).toBe('1 – 2');
  });
});

describe('the ways to other pages', () => {
  const pages = (page: number, count: number) => {
    const labels = { label: 'Pages', previousLabel: 'Back', nextLabel: 'On' };
    const onChange = mock();
    draw(ui.Pagination, { ...labels, page, count, onChange, href: (n) => `?p=${String(n)}` });
    return onChange;
  };
  const texts = (): (string | null)[] => all('li').map((el) => el.textContent);
  test('lead to the page before and the page after, and at an end to none', () => {
    pages(2, 3);
    expect(attributes(named('Back'), 'href', 'aria-disabled')).toEqual(['?p=1', null]);
    expect(attributes(named('On'), 'href', 'aria-disabled')).toEqual(['?p=3', null]);
    pages(1, 1);
    for (const name of ['Back', 'On'])
      expect(attributes(named(name), 'href', 'role', 'aria-disabled')).toEqual([
        null,
        'link',
        'true',
      ]);
  });
  test('have a gap where pages are left out, but not for a single one', () => {
    pages(5, 9);
    expect(texts()).toEqual(['', '1', '…', '4', '5', '6', '…', '9', '']);
    pages(4, 7);
    expect(texts()).toEqual(['', '1', '2', '3', '4', '5', '6', '7', '']);
  });
  test('a new tab is left to the browser', () => {
    const onChange = pages(1, 3);
    const press = (keys: MouseEventInit): boolean => {
      const event = new MouseEvent('click', { bubbles: true, cancelable: true, ...keys });
      // Else happy-dom follows the link
      document.addEventListener('click', (e) => e.preventDefault(), { once: true });
      const stop = spyOn(event, 'preventDefault');
      named('On').dispatchEvent(event);
      return stop.mock.calls.length > 1;
    };
    expect([{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }].map(press)).toEqual([
      false,
      false,
      false,
    ]);
    expect(onChange).not.toHaveBeenCalled();
    expect(press({})).toBe(true);
    expect(onChange.mock.calls).toEqual([[2]]);
  });
});

describe('what holds other things', () => {
  test('a grid has a class only for another width', () => {
    draw(ui.Grid, { className: 'mine' });
    expect(one('div').className).toBe('soroe-grid mine');
    draw(ui.Grid, { column: 'l' as const });
    expect(one('div').className).toBe('soroe-grid is-l');
  });
  test('hidden words are only read by themselves when they are a status', () => {
    draw(ui.VisuallyHidden, { children: 'x' });
    expect(one('span').getAttribute('role')).toBeNull();
    draw(ui.VisuallyHidden, { children: 'x', status: true });
    expect(one('span').getAttribute('role')).toBe('status');
  });
  test('a drawer is at the end, unless it is said', () => {
    const props = { id: 'd', title: 'Pages', closeLabel: 'Close', children: 'x' };
    draw(ui.Drawer, props);
    expect(one('dialog').classList.contains('is-start')).toBe(false);
    draw(ui.Drawer, { ...props, side: 'start' as const });
    expect(one('dialog').classList.contains('is-start')).toBe(true);
  });
  test('a question about something that is lost has a red button, unless it is said', () => {
    const words = { title: 'Go?', description: '', confirmLabel: 'Go', cancelLabel: 'Stay' };
    const props = { id: 'c', onConfirm: mock(), ...words };
    draw(ui.ConfirmDialog, props);
    expect(all('button').map((el) => el.classList.contains('is-danger'))).toEqual([false, true]);
    draw(ui.ConfirmDialog, { ...props, tone: 'primary' as const });
    expect(all('.is-danger')).toEqual([]);
  });
  test('fields are off only when it is said, and have no empty hint', () => {
    const props = { legend: 'Name', children: 'x' };
    for (const hint of [undefined, null, false, '']) {
      draw(ui.Fieldset, { ...props, hint });
      expect([one('fieldset').hasAttribute('disabled'), all('p').length]).toEqual([false, 0]);
      expect(one('fieldset').hasAttribute('aria-describedby')).toBe(false);
    }
    draw(ui.Fieldset, { ...props, hint: 'As in your passport', disabled: true, error: 'Empty' });
    expect(one('fieldset').hasAttribute('disabled')).toBe(true);
    const [hint, error] = (one('fieldset').getAttribute('aria-describedby') ?? '').split(' ');
    expect(one('p').id).toBe(hint ?? '');
    expect(attributes(one('[aria-live]'), 'id', 'aria-live')).toEqual([error ?? '', 'polite']);
  });
});

describe('a data table', () => {
  type Row = { id: string };
  const cell = ({ id }: Row): string => id;
  const columns = [
    { id: 'name', title: 'Name', sortable: true, cell },
    { id: 'kind', title: 'Kind', cell },
    { id: 'size', title: 'Size', end: true, cell },
  ];
  const table = { label: 'Files', columns, rows: [{ id: 'a' }, { id: 'b' }] };
  const classes = (selector: string): string[] => all(selector).map((el) => el.className);
  test('numbers are at the end, with their title', () => {
    draw(ui.DataTable<Row>, table);
    // The first one names the rows
    expect(classes('thead th')).toEqual(['soroe-name soroe-readable', '', 'is-end']);
    expect(classes('tbody tr:first-child > *')).toEqual([
      'soroe-name soroe-readable',
      '',
      'is-end',
    ]);
    expect(one('tbody th').getAttribute('scope')).toBe('row');
  });
  test('the arrow says which way it is sorted', () => {
    const arrow = (): string => one('[class*="arrows"]').className;
    draw(ui.DataTable<Row>, table);
    expect(arrow()).toBe('soroe-arrows');
    const sort = { column: 'name', direction: 'descending' } as const;
    draw(ui.DataTable<Row>, { ...table, sort });
    expect(arrow()).toBe('soroe-arrows is-descending');
  });
  test('the box for all is ticked for all, and half for some', async () => {
    const box = () => named('All') as HTMLInputElement;
    const choose = (selected: string[]): void =>
      draw(ui.DataTable<Row>, { ...table, selected, selectAllLabel: 'All', onSelect: mock() });
    choose(['a']);
    await waitFor(() => box().indeterminate);
    expect(box().checked).toBe(false);
    expect(classes('tbody tr')).toEqual(['is-selected', '']);
    expect(all('input[type="checkbox"]')).toHaveLength(3);
    choose(['a', 'b']);
    await waitFor(() => !box().indeterminate);
    expect(box().checked).toBe(true);
  });
});

test('the steps behind are done, and the one that is open is not', () => {
  const items = ['a', 'b', 'c'].map((id) => ({ id, title: id }));
  draw(ui.Steps, { label: 'Order', items, current: 'b', doneLabel: 'Done' });
  expect(all('[class*="step-number"]').map((el) => el.classList.contains('is-done'))).toEqual([
    true,
    false,
    false,
  ]);
  expect(all('li').map((el) => el.textContent)).toEqual(['aDone', '2b', '3c']);
});

test('the way back up: links, then the page itself', () => {
  draw(ui.Breadcrumbs, {
    label: 'Way',
    items: [{ title: 'Home', href: '/' }, { title: 'This' }],
  });
  expect(all('a').map((el) => attributes(el, 'href', 'aria-current'))).toEqual([['/', null]]);
  expect(one('[aria-current="page"]').textContent).toBe('This');
});
