/** The story list of `iframe.html?navigator=true` (`--preview-only`). */
import { expect, spyOn, test } from 'bun:test';

import type { IndexEntry } from '../../src/shared/types';
import { showNavigator } from '../../src/ui/preview/navigator';
import { setupDom } from '../support/dom';

setupDom('<div id="storybook-root"></div>');

const entry = (id: string, title: string, name: string, type: IndexEntry['type'] = 'story') =>
  ({ id, title, name, type, exportName: name, importPath: './x', tags: [] }) satisfies IndexEntry;

const entries = [
  entry('forms-button--docs', 'Forms/Button', 'Docs', 'docs'),
  entry('forms-button--primary', 'Forms/Button', 'Primary'),
  entry('forms-input--empty', 'Forms/Input', 'Empty'),
  entry('intro--docs', 'Intro', 'Docs', 'docs'),
];

test('goes to the first entry when none is selected', () => {
  const replace = spyOn(globalThis.location, 'replace').mockImplementation(() => undefined);
  try {
    showNavigator(entries, null);
    expect(replace).toHaveBeenCalledWith('?id=forms-button--docs&viewMode=docs&navigator=true');
    showNavigator([], null);
    expect(replace).toHaveBeenCalledTimes(1);
    expect(document.querySelector('nav')).toBeNull();
  } finally {
    replace.mockRestore();
  }
});

test('lists the stories by title, open at the current one', () => {
  showNavigator(entries, 'forms-button--primary');
  const nav = document.querySelector('nav');
  expect(document.body.firstElementChild).toBe(nav);
  const groups = [...(nav?.querySelectorAll('details') ?? [])];
  expect(groups.map((d) => [d.querySelector('summary')?.textContent, d.open])).toEqual([
    ['Forms', true],
    ['Button', true],
    ['Input', false],
    ['Intro', false],
  ]);
  const current = [...(nav?.querySelectorAll('[aria-current]') ?? [])];
  expect(current.map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
    ['Primary', '?id=forms-button--primary&viewMode=story&navigator=true'],
  ]);
});
