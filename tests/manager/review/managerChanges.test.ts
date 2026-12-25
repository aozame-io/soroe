/** Change detection in the sidebar: the dev server's statuses, the rows' icons and the button. */
import { beforeAll, describe, expect, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { $, $$, bootManager, devMessage, entry, managerConfigScript } from '../../managerBoot';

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
const toggle = (): HTMLElement => $('.soroe-changes-toggle');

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
    expect(toggle().textContent).toBe('Show new and modified stories');
    expect(toggle().getAttribute('aria-label')).toBe(
      'Show new and modified stories since last commit',
    );
  });

  test('the button shows only the new and modified stories, and clears again', async () => {
    toggle().click();
    await flush();
    expect(statusesParam()).toBe('modified;new');
    expect(toggle().textContent).toBe('Showing new and modified stories');
    expect(toggle().getAttribute('aria-pressed')).toBe('true');
    $$('.soroe-branch').forEach((branch) => {
      if (branch.closest('li')?.getAttribute('aria-expanded') === 'false') branch.click();
    });
    await flush();
    expect(shown().toSorted()).toEqual(['badge--basic', 'button--primary', 'button--secondary']);
    // with the modified filter on, modified rows show their mark too
    expect(icons('Primary')).toEqual(['modified']);
    $('.soroe-changes [aria-label="Clear"]').click();
    await flush();
    expect(statusesParam()).toBeNull();
    toggle().click();
    toggle().click();
    expect(statusesParam()).toBeNull();
  });

  test('a test status shows next to the change mark', async () => {
    const { internal_fullStatusStore: store } =
      await import('../../../src/client/manager/statusApi');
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

  test('the dev server pushes new changes; with none, the button goes away', async () => {
    await devMessage({ type: 'changes', changes: { 'card--basic': 'status-value:modified' } });
    expect(toggle().textContent).toBe('Show modified stories');
    expect(icons('Badge')).toEqual([]);
    await devMessage({ type: 'changes', changes: { 'card--basic': 'status-value:new' } });
    expect(toggle().textContent).toBe('Show new stories');
    // the same changes again: nothing to redo
    await devMessage({ type: 'changes', changes: { 'card--basic': 'status-value:new' } });
    await devMessage({ type: 'changes', changes: 'nope' });
    await devMessage({ type: 'changes', changes: {} });
    expect($('.soroe-changes').hidden).toBe(true);
  });
});
