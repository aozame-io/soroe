/** The ids of parts that are drawn apart from each other, on one page. */
import { expect, test } from 'bun:test';

import { jsx, render } from '#preact';
import { Popover, Switch } from '#ui/jsx';

import { setupDom } from '../../support/dom';

setupDom();

test('parts of separate drawings have ids of their own, that stay', () => {
  const [one, two] = [document.createElement('div'), document.createElement('div')];
  document.body.append(one, two);
  const draw = (): void => {
    render(jsx(Popover, { label: 'Filter', title: 'Filter', children: 'Tags' }), one);
    render(jsx(Switch, { checked: false, onChange: () => undefined, children: 'Run' }), two);
  };
  const ids = (): string[] => [...document.querySelectorAll('[id]')].map(({ id }) => id);
  draw();
  const first = ids();
  expect(first.length).toBeGreaterThanOrEqual(2);
  expect(new Set(first).size).toBe(first.length);
  draw();
  expect(ids()).toEqual(first);
});
