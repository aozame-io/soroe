/** Change detection in the sidebar: the dev server's statuses, the rows' icons and the switch. */
import { beforeAll, describe, expect, test } from 'bun:test';

import { flush, setupDom } from '../../support/dom';
import {
  $,
  $$,
  bootManager,
  devMessage,
  entry,
  managerConfigScript,
} from '../../support/managerBoot';

setupDom(managerConfigScript());

const ENTRIES = [
  entry('Button', 'Primary'),
  entry('Button', 'Secondary'),
  entry('Badge', 'Basic'),
  entry('Card', 'Basic'),
];

const statusesParam = (): string | null => new URLSearchParams(location.search).get('statuses');
const shown = (): string[] =>
  $$('.soroe-sidebar-body .soroe-leaf').map((l) => l.dataset['id'] ?? '');
/** The status icons of a row, by its label. */
const icons = (label: string): string[] => {
  const row = $$('.soroe-sidebar-body .soroe-node').find(
    (n) => n.querySelector('.soroe-node-label')?.textContent === label,
  );
  if (row === undefined) throw new Error(`no row ${label}`);
  return [...row.querySelectorAll<HTMLElement>('.soroe-status')].map(
    (s) => s.dataset['status'] ?? '',
  );
};
/** The choices of the switch, the chosen one in brackets. */
const choices = (): string[] =>
  $$('.soroe-changes label').map((l) =>
    l.querySelector('input')?.checked === true ? `[${l.textContent}]` : l.textContent,
  );
const choose = async (name: string): Promise<void> => {
  $$('.soroe-changes label')
    .find((l) => l.textContent === name)
    ?.querySelector('input')
    ?.click();
  await flush();
};

beforeAll(async () => {
  await bootManager({
    url: '/?path=/story/card--basic',
    entries: ENTRIES,
    fetchOther: (url) =>
      url.endsWith('__soroe/changes')
        ? Response.json({
            'button--primary': 'status-value:modified',
            'button--secondary': 'status-value:modified',
            'badge--basic': 'status-value:new',
            'card--basic': 'status-value:affected',
            'nope--x': 'status-value:bogus',
          })
        : undefined,
  });
  await flush();
  $$('.soroe-branch').forEach((branch) => {
    branch.click();
  });
  await flush();
});

describe('change detection', () => {
  test('new stories show their mark; modified and related ones do not until filtered', () => {
    expect(icons('Badge')).toEqual(['new']);
    expect(icons('Button')).toEqual([]);
    expect(icons('Card')).toEqual([]);
    expect(choices()).toEqual(['[All]', 'Changed only']);
  });

  test('each story says how it differs, the strongest first', async () => {
    const { changeOf } = await import('../../../src/ui/manager/review/changes');
    const ids = ['badge--basic', 'button--primary', 'card--basic', 'nope--x', 'other--y'];
    expect(ids.map((id) => changeOf(id))).toEqual([
      'new',
      'modified',
      'affected',
      undefined,
      undefined,
    ]);
  });

  test('the switch shows only the new and modified stories, and all again', async () => {
    await choose('Changed only');
    expect(statusesParam()).toBe('modified;new');
    expect(choices()).toEqual(['All', '[Changed only]']);
    $$('.soroe-branch').forEach((branch) => {
      if (branch.closest('li')?.getAttribute('aria-expanded') === 'false') branch.click();
    });
    await flush();
    expect(shown().toSorted()).toEqual(['badge--basic', 'button--primary', 'button--secondary']);
    // with the modified filter on, modified rows show their mark too
    expect(icons('Primary')).toEqual(['modified']);
    await choose('All');
    expect(statusesParam()).toBeNull();
    expect(choices()).toEqual(['[All]', 'Changed only']);
  });

  test('a test status shows next to the change mark', async () => {
    const { internal_fullStatusStore: store } = await import('../../../src/ui/manager/statusApi');
    store.set([
      {
        storyId: 'badge--basic',
        typeId: 'acme/tests',
        value: 'status-value:error',
        title: '',
        description: '',
      },
    ]);
    await flush();
    expect(icons('Badge')).toEqual(['new', 'error']);
    store.unset(['badge--basic']);
    await flush();
  });

  test('the dev server pushes new changes; with none, the switch goes away once it shows all', async () => {
    await devMessage({ type: 'changes', changes: { 'card--basic': 'status-value:modified' } });
    expect($('.soroe-changes').hidden).toBe(false);
    expect(icons('Badge')).toEqual([]);
    await devMessage({ type: 'changes', changes: { 'card--basic': 'status-value:new' } });
    expect(icons('Card')).toEqual(['new']);
    // the same changes again: nothing to redo
    await devMessage({ type: 'changes', changes: { 'card--basic': 'status-value:new' } });
    await devMessage({ type: 'changes', changes: 'nope' });
    await choose('Changed only');
    await devMessage({ type: 'changes', changes: {} });
    // Nothing is left to list, and only the switch says why
    expect(shown()).toEqual([]);
    expect(choices()).toEqual(['All', '[Changed only]']);
    await choose('All');
    expect($('.soroe-changes').hidden).toBe(true);
    expect(shown().length).toBeGreaterThan(0);
  });
});
