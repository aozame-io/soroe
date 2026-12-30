/**
 * Statuses in the manager UI: `experimental_getStatusStore`, sidebar icons (most critical status of
 * a story, aggregated on its component and group), the status filters and their `statuses=` URL,
 * and the sync with the preview.
 */
import { beforeAll, describe, expect, test } from 'bun:test';

// oxlint-disable-next-line import/no-namespace -- 型だけ（本体は setupDom の後に import する）
import type * as Manager from '../../../src/manager';
import type { Status } from '../../../src/shared/status/statusStore';
import type { API } from '../../../src/ui/manager/apiTypes';
import { deliver, flush, setupDom } from '../../support/dom';
import {
  $,
  $$,
  bootManager,
  entry,
  managerConfigScript,
  type Boot,
} from '../../support/managerBoot';

setupDom(managerConfigScript());

const ENTRIES = [
  entry('Button', 'Primary'),
  entry('Button', 'Secondary'),
  entry('Form/Input', 'Basic', { id: 'form-input--basic' }),
  entry('Form/Input', 'Clicks', { id: 'form-input--clicks', tags: ['dev', 'play-fn'] }),
  entry('Form/Input', 'Works', {
    id: 'form-input--clicks:works',
    subtype: 'test',
    parent: 'form-input--clicks',
    parentName: 'Clicks',
    tags: ['dev', 'test-fn'],
  }),
];

const status = (storyId: string, typeId: string, value: Status['value']): Status => ({
  storyId,
  typeId,
  value,
  title: `${typeId} ${value}`,
  description: '',
});

const rowStatus = (selector: string): string | undefined =>
  document.querySelector<HTMLElement>(`${selector} .soroe-status`)?.dataset['status'];
const shown = (): string[] =>
  $$('.soroe-sidebar-body .soroe-leaf').map((l) => l.dataset['id'] ?? '');
const statusesParam = (): string | null => new URLSearchParams(location.search).get('statuses');
const addonEvents = (boot: Boot): Record<string, unknown>[] =>
  (boot.preview.posted as Record<string, unknown>[]).filter((m) => m['type'] === 'addonEvent');

let manager: typeof Manager;
let boot: Boot;
let api: API;
let initial: string | null;

beforeAll(async () => {
  manager = await import('../../../src/manager');
  boot = await bootManager({
    url: '/?path=/story/button--primary&statuses=new;!related',
    entries: ENTRIES,
  });
  ({ api } = boot);
  initial = statusesParam();
  await api.resetStatusFilters();
  await flush();
  // every click redraws the tree, so look for the next collapsed branch each time
  // oxlint-disable-next-line no-restricted-syntax -- every click redraws the tree: goes on until no branch is closed
  for (;;) {
    const collapsed = $$('.soroe-branch').find(
      (b) => b.closest('li')?.getAttribute('aria-expanded') === 'false',
    );
    if (collapsed === undefined) break;
    collapsed.click();
  }
});

describe('statuses in the sidebar', () => {
  test('a story shows its most critical status; its component and group the worst below', async () => {
    const tests = manager.experimental_getStatusStore('acme/tests');
    tests.set([
      status('button--primary', 'acme/tests', 'status-value:success'),
      status('form-input--basic', 'acme/tests', 'status-value:warning'),
      status('form-input--clicks:works', 'acme/tests', 'status-value:error'),
    ]);
    manager
      .experimental_getStatusStore('storybook/review')
      .set([status('button--primary', 'storybook/review', 'status-value:reviewing')]);
    manager
      .experimental_getStatusStore('acme/lint')
      .set([status('button--primary', 'acme/lint', 'status-value:pending')]);
    await flush();
    // the review status is not the row's status
    expect(rowStatus('.soroe-leaf[data-id="button--primary"]')).toBe('success');
    expect(rowStatus('.soroe-leaf[data-id="button--secondary"]')).toBeUndefined();
    expect(rowStatus('.soroe-leaf[data-id="form-input--basic"]')).toBe('warning');
    // the story holding a failing test
    expect(rowStatus('.soroe-leaf[data-id="form-input--clicks"]')).toBe('error');
    expect($('.soroe-leaf[data-id="form-input--clicks"]').className).toContain('has-status-error');
    expect(rowStatus('.soroe-root-label')).toBeDefined();
    expect(
      $$('.soroe-status')
        .map((s) => s.dataset['status'])
        .toSorted((a, b) => String(a).localeCompare(String(b))),
    ).toContain('error');
    expect(manager.experimental_useStatusStore((all) => Object.keys(all).length)).toBe(3);
    expect(Object.keys(manager.experimental_useStatusStore())).toContain('button--primary');
    manager.internal_fullStatusStore.unset();
    await flush();
    expect($$('.soroe-status')).toHaveLength(0);
  });
});

describe('status filters', () => {
  test('the URL is read at start and written back', async () => {
    expect(initial).toBe('new;!related');
    const { parseStatusesParam } = await import('../../../src/ui/manager/sidebar/statuses');
    expect(parseStatusesParam('new;!related;bogus;')).toEqual({
      included: ['status-value:new'],
      excluded: ['status-value:affected'],
    });
    expect(parseStatusesParam(undefined)).toEqual({ included: [], excluded: [] });
    await api.setAllStatusFilters(['status-value:error'], ['status-value:affected']);
    expect(statusesParam()).toBe('error;!related');
    await api.resetStatusFilters();
    expect(statusesParam()).toBeNull();
  });

  test('include / exclude stories by status, through the API', async () => {
    const changes = manager.experimental_getStatusStore('storybook/change-detection');
    changes.set([
      status('button--primary', 'storybook/change-detection', 'status-value:new'),
      status('form-input--basic', 'storybook/change-detection', 'status-value:affected'),
    ]);
    await flush();
    await api.addStatusFilters(['status-value:new'], false);
    expect(shown()).toEqual(['button--primary']);
    await api.addStatusFilters(['status-value:affected'], true);
    await api.removeStatusFilters(['status-value:new']);
    expect(shown()).not.toContain('form-input--basic');
    expect(shown()).toContain('button--secondary');
    await api.resetStatusFilters();
    expect(shown()).toContain('form-input--basic');
  });

  test('the filter panel lists the change-detection statuses', async () => {
    $('.soroe-filter > .soroe-toolbar-tool').click();
    const box = (label: string): HTMLInputElement => {
      const el = document.querySelector<HTMLInputElement>(
        `.soroe-filter-panel input[aria-label="${label}"]`,
      );
      if (el === null) throw new Error(`no checkbox ${label}`);
      return el;
    };
    expect(box('status filter: New')).toBeDefined();
    expect(box('status filter: Related')).toBeDefined();
    expect(document.querySelector('input[aria-label="status filter: Reviewing"]')).toBeNull();
    box('status filter: New').click();
    expect(statusesParam()).toBe('new');
    expect(shown()).toEqual(['button--primary']);
    expect($('.soroe-filter > .soroe-toolbar-tool').getAttribute('aria-label')).toBe(
      '1 active tag filter',
    );
    $('.soroe-filter-panel button[aria-label="Exclude status: Related"]').click();
    expect(statusesParam()).toBe('new;!related');
    $('#deselect-all').click();
    expect(statusesParam()).toBeNull();
    $('.soroe-filter > .soroe-toolbar-tool').click();
    manager.internal_fullStatusStore.unset();
    await flush();
  });
});

describe('sync with the preview', () => {
  test('local changes go to the preview, the preview gets the state on request', async () => {
    manager
      .experimental_getStatusStore('acme/tests')
      .set([status('button--secondary', 'acme/tests', 'status-value:error')]);
    const sent = addonEvents(boot).at(-1);
    expect(sent?.['event']).toBe('UNIVERSAL_STORE:storybook/status');
    deliver(
      { type: 'addonEvent', event: 'UNIVERSAL_STORE:storybook/status:request', args: [] },
      boot.preview.win,
    );
    const answer = addonEvents(boot).at(-1);
    expect(answer?.['event']).toBe('UNIVERSAL_STORE:storybook/status');
    expect(JSON.stringify(answer?.['args'])).toContain('button--secondary');
  });

  test("the preview's changes replace the manager's copy without being sent back", async () => {
    const before = addonEvents(boot).length;
    deliver(
      {
        type: 'addonEvent',
        event: 'UNIVERSAL_STORE:storybook/status',
        args: [
          { 'button--primary': { p: status('button--primary', 'p', 'status-value:warning') } },
          'preview',
        ],
      },
      boot.preview.win,
    );
    await flush();
    expect(Object.keys(manager.internal_fullStatusStore.getAll())).toEqual(['button--primary']);
    expect(rowStatus('.soroe-leaf[data-id="button--primary"]')).toBe('warning');
    expect(addonEvents(boot)).toHaveLength(before);
  });
});
