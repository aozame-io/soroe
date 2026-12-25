/** Navigation and what is told, of the design system's library: roles, states and what they do. */
import { afterEach, expect, test } from 'bun:test';

import type { ComponentChildren } from '#preact';

import { flush, setupDom } from '../../dom';

setupDom();
const { jsx, render } = await import('#preact');
const ui = await import('../../../packages/ui/jsx/index');
const { pagesToShow } = await import('../../../packages/ui/jsx/lib/pages');

afterEach(() => document.body.replaceChildren());

function draw(view: ComponentChildren): HTMLElement {
  const box = document.createElement('div');
  document.body.append(box);
  render(view, box);
  return box;
}
const texts = (box: Element, selector: string): string[] =>
  [...box.querySelectorAll(selector)].map((el) => el.textContent);
const fire = (el: Element | null | undefined, event: Event): boolean =>
  el?.dispatchEvent(event) ?? false;

test('the first, the last and the near pages are shown, and a gap is of two pages or more', () => {
  expect(pagesToShow(1, 1)).toEqual([1]);
  expect(pagesToShow(1, 9)).toEqual([1, 2, null, 9]);
  expect(pagesToShow(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  expect(pagesToShow(5, 9)).toEqual([1, null, 4, 5, 6, null, 9]);
  expect(pagesToShow(9, 9)).toEqual([1, null, 8, 9]);
});

test('pages are links; with onChange a plain click does not follow them', () => {
  const opened: number[] = [];
  const props = {
    label: 'Pages',
    previousLabel: 'Previous',
    nextLabel: 'Next',
    page: 1,
    count: 3,
    href: (page: number) => `/list/${String(page)}`,
  };
  const click = (box: Element, init?: MouseEventInit): boolean =>
    fire(
      box.querySelector('[aria-label="Next"]'),
      new MouseEvent('click', { bubbles: true, cancelable: true, ...init }),
    );
  const box = draw(jsx(ui.Pagination, { ...props, onChange: (n) => void opened.push(n) }));
  expect(box.querySelector('[aria-label="Next"]')?.getAttribute('href')).toBe('/list/2');
  expect(box.querySelector('[aria-label="Previous"]')?.hasAttribute('href')).toBe(false);
  expect(texts(box, '[aria-current="page"]')).toEqual(['1']);
  expect(click(box)).toBe(false);
  expect(click(box, { ctrlKey: true })).toBe(true);
  expect(opened).toEqual([2]);
  expect(click(draw(jsx(ui.Pagination, props)))).toBe(true);
});

test('a trail, a list of pages and steps say where the user is', () => {
  const box = draw([
    jsx(ui.Breadcrumbs, { label: 'Trail', items: [{ title: 'A', href: '/a' }, { title: 'B' }] }),
    jsx(ui.Breadcrumbs, { label: 'Trail', items: [{ title: 'C', href: '/c' }] }),
    jsx(ui.NavList, {
      label: 'Docs',
      items: [
        {
          title: 'D',
          href: '/d',
          icon: 'docs',
          items: [{ title: 'E', href: '/e', current: true }],
        },
      ],
    }),
    jsx(ui.SkipLink, { to: 'main', children: 'Skip' }),
  ]);
  expect(texts(box, '[aria-current="page"]')).toEqual(['B', 'C', 'E']);
  expect(box.lastElementChild?.getAttribute('href')).toBe('#main');
  const steps = draw(
    jsx(ui.Steps, {
      label: 'Order',
      doneLabel: 'Done',
      current: 'b',
      items: ['a', 'b', 'c'].map((id) => ({ id, title: id })),
    }),
  );
  expect(texts(steps, 'li')).toEqual(['aDone', '2b', '3c']);
  expect(texts(steps, '[aria-current="step"]')).toEqual(['2b']);
});

test('a meter stays between its ends', () => {
  const now = (value: number, max: number): (string | null | undefined)[] => {
    const box = draw(jsx(ui.Meter, { label: 'Disk', value, max, text: 'x', tone: 'warning' }));
    const [meter, bar] = [box.querySelector('[role="meter"]'), box.querySelector('rect')];
    return [meter?.getAttribute('aria-valuenow'), bar?.getAttribute('width')];
  };
  expect([now(3, 4), now(9, 4), now(0, 0)]).toEqual([
    ['3', '75'],
    ['4', '100'],
    ['0', '0'],
  ]);
});

test('a skeleton is only for the eye', () => {
  const box = draw(jsx(ui.Skeleton, { lines: 2 }));
  expect(box.firstElementChild?.getAttribute('aria-hidden')).toBe('true');
  expect(box.querySelectorAll('span > span')).toHaveLength(2);
});

test('disclosures of an accordion have headings and may share a name', () => {
  const box = draw(
    jsx(ui.Accordion, {
      children: jsx(ui.Disclosure, { title: 'Why?', level: 3, name: 'faq', children: 'So.' }),
    }),
  );
  expect(texts(box, 'summary > h3')).toEqual(['Why?']);
  expect(box.querySelector('details')?.getAttribute('name')).toBe('faq');
});

test('a disclosure with a heading says whether it is open; one without leaves it to the browser', async () => {
  const box = draw(jsx(ui.Disclosure, { title: 'Why?', level: 3, children: 'So.' }));
  const details = box.querySelector('details');
  const said = (): string | null | undefined =>
    box.querySelector('summary')?.getAttribute('aria-expanded');
  // Preact runs effects up to 100 ms after it draws, where no frame comes
  await flush(150);
  expect(said()).toBe('false');
  details?.toggleAttribute('open', true);
  fire(details, new Event('toggle'));
  expect(said()).toBe('true');
  render(jsx(ui.Disclosure, { title: 'Why?', children: 'So.' }), box);
  await flush(150);
  fire(details, new Event('toggle'));
  expect(said()).toBe(null);
});

test('a toast goes after its time, not while it is held, and never with an action', async () => {
  const closed: string[] = [];
  const toast = (children: string, more: { actions?: string; tone?: 'danger' } = {}) =>
    draw(
      jsx(ui.Toast, {
        children,
        closeLabel: 'Close',
        seconds: 0.4,
        onClose: () => void closed.push(children),
        ...more,
      }),
    );
  toast('action', { actions: 'Undo' });
  const failed = toast('failed', { tone: 'danger' });
  const held = toast('held').firstElementChild;
  const focused = toast('focused').firstElementChild;
  toast('plain');
  await flush(60); // the listeners and the time start after it is drawn
  fire(held, new MouseEvent('mouseenter'));
  fire(focused, new FocusEvent('focus'));
  await flush(700);
  expect(closed).toEqual(['plain']);
  fire(held, new MouseEvent('mouseleave'));
  fire(focused, new FocusEvent('blur'));
  await flush(700);
  expect(closed.toSorted()).toEqual(['focused', 'held', 'plain']);
  failed.querySelector('button')?.click();
  expect(closed).toHaveLength(4);
});
