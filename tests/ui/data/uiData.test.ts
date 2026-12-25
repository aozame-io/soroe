/** What shows data in the design system's library, and the small actions on it. */
import { afterEach, expect, spyOn, test } from 'bun:test';

import type { ComponentChildren } from '#preact';

import { flush, setupDom } from '../../dom';

setupDom();
const { jsx, render } = await import('#preact');
const ui = await import('../../../packages/ui/jsx/index');
const { initials } = await import('../../../packages/ui/jsx/lib/initials');

afterEach(() => render(null, document.body));

const draw = (view: ComponentChildren): void => render(view, document.body);
const buttons = (): HTMLButtonElement[] => [...document.querySelectorAll('button')];

test('the letters of a name', () => {
  const names = ['Ada Lovelace', ' ada  king lovelace ', 'grace', '山田 太郎', '👩‍🚀 crew', ''];
  expect(names.map(initials)).toEqual(['AL', 'AL', 'G', '山太', '👩‍🚀C', '']);
});

test('an avatar has its name, unless that is written beside it', () => {
  draw([
    jsx(ui.Avatar, { name: 'Ada' }),
    jsx(ui.Avatar, { name: 'Ada', isNamed: true }),
    jsx(ui.Avatar, { name: 'Ada', src: '/a.png' }),
    jsx(ui.Avatar, { name: 'Ada', src: '/a.png', isNamed: true }),
  ]);
  const said = [...document.body.children].map((el) =>
    ['aria-label', 'aria-hidden', 'alt'].map((name) => el.getAttribute(name)),
  );
  expect(said).toEqual([
    ['Ada', null, null],
    [null, 'true', null],
    [null, null, 'Ada'],
    [null, null, ''],
  ]);
});

test('taking a tag away moves the focus to the next, then back, then to the list', () => {
  const removed: string[] = [];
  const show = (ids: string[]): void => {
    draw(
      jsx(ui.Tags<string>, {
        label: 'Filters',
        items: ids.map((id) => ({ id, title: id })),
        removeLabel: (title) => `Remove ${title}`,
        onRemove: (id) => {
          removed.push(id);
          show(ids.filter((other) => other !== id));
        },
      }),
    );
  };
  const focused = (): string | null | undefined =>
    document.activeElement?.getAttribute('aria-label');
  show(['a', 'b', 'c']);
  buttons()[1]?.click();
  expect(focused()).toBe('Remove c');
  buttons()[1]?.click();
  expect(focused()).toBe('Remove a');
  buttons()[0]?.click();
  expect(focused()).toBe('Filters');
  expect(removed).toEqual(['b', 'c', 'a']);
  draw(jsx(ui.Tags<string>, { label: 'Tags', items: [{ id: 'x', title: 'x' }] }));
  expect(buttons()).toEqual([]);
});

test('copying is said, and when it is not allowed the page hears it', async () => {
  const copied: string[] = [];
  const errors: unknown[] = [];
  let isAllowed = true;
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
      writeText: async (text: string) => {
        if (!isAllowed) throw new Error('no');
        copied.push(text);
      },
    },
  });
  const button = (key: string): ComponentChildren =>
    jsx(
      ui.CopyButton,
      { text: 'x', label: 'Copy', copiedLabel: 'Copied', onError: (e) => void errors.push(e) },
      key,
    );
  const status = (): string | undefined => document.querySelector('[role="status"]')?.textContent;
  // The word goes after 3 seconds, which here are over at once
  const wait = globalThis.setTimeout;
  const timer = spyOn(globalThis, 'setTimeout');
  timer.mockImplementation(((run: () => void, ms?: number) =>
    wait(run, ms === 3000 ? 100 : ms)) as typeof setTimeout);
  draw(button('a'));
  expect(status()).toBe('');
  buttons()[0]?.click();
  await flush();
  expect([copied, status(), buttons()[0]?.textContent]).toEqual([['x'], 'Copied', 'Copy']);
  await flush(300);
  timer.mockRestore();
  expect(status()).toBe('');
  isAllowed = false;
  draw(button('b'));
  buttons()[0]?.click();
  await flush();
  expect([errors.length, status()]).toEqual([1, '']);
});

test('names and values, code and columns are what HTML has for them', () => {
  draw([
    jsx(ui.DataList, { items: [{ name: 'Owner', value: 'Ada' }] }),
    jsx(ui.CodeBlock, { label: 'Install', children: 'bun i' }),
    jsx(ui.Code, { children: 'x' }),
    jsx(ui.Separator, {}),
    jsx(ui.VisuallyHidden, { children: 'hidden' }),
    jsx(ui.Grid, { column: 's', id: 'grid' }),
  ]);
  expect(document.querySelector('dt')?.nextElementSibling?.textContent).toBe('Ada');
  const block = document.querySelector('pre');
  expect([block?.tabIndex, block?.getAttribute('aria-label')]).toEqual([0, 'Install']);
  expect(document.querySelectorAll('hr, #grid')).toHaveLength(2);
});
