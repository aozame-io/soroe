/** `features: { controls: false, … }` in the config leaves the built-in panels and tools out. */
import { beforeAll, expect, test } from 'bun:test';

import { deliver, flush, setupDom } from '../support/dom';
import {
  $,
  $$,
  bootManager,
  entry,
  key,
  managerConfigScript,
  type Boot,
} from '../support/managerBoot';

const NAMES = [
  'controls',
  'actions',
  'interactions',
  'a11y',
  'backgrounds',
  'outline',
  'viewport',
  'toolbars',
];
setupDom(managerConfigScript({ features: Object.fromEntries(NAMES.map((name) => [name, false])) }));

let booted: Boot;

beforeAll(async () => {
  booted = await bootManager({
    url: '/?path=/story/button--one',
    entries: [entry('Button', 'One')],
  });
  const globalTypes = { theme: { toolbar: { items: ['light', 'dark'] } } };
  deliver({ type: 'previewReady', globalTypes, initialGlobals: {} }, booted.preview.win);
  const told = { args: {}, initialArgs: {}, argTypes: {}, parameters: {}, storyGlobals: {} };
  deliver({ type: 'storyPrepared', id: 'button--one', ...told }, booted.preview.win);
  await flush();
});

test('only the Code panel and the zoom buttons are left', () => {
  expect($$('[role="tab"][data-panel]').map((el) => el.dataset['panel'])).toEqual(['code']);
  const names = $$('.soroe-toolbar button, .soroe-toolbar select').map(
    (el) => el.getAttribute('aria-label') ?? el.textContent,
  );
  expect(names).toContain('Zoom in');
  const joined = names.join('\n');
  ['theme', 'Background color', 'grid', 'outline', 'Viewport', 'Vision'].forEach((gone) => {
    expect(joined).not.toContain(gone);
  });
  expect($('.soroe-panel-body').textContent).toContain('No source available.');
});

test('the shortcut of a tool that is off does nothing', async () => {
  booted.preview.posted.length = 0;
  key('o', { code: 'KeyO', altKey: true });
  await flush();
  expect(JSON.stringify(booted.preview.posted)).not.toContain('outline');
});

test('without tags there is nothing to filter, and without defaults nothing to reset', async () => {
  const filter = $('.soroe-filter > .soroe-toolbar-tool');
  expect(filter.classList.contains('soroe-toolbar-is-active')).toBe(false);
  filter.click();
  await flush();
  expect($('.soroe-filter-panel').textContent).toBe(
    'No tags yet. Add tags to stories to filter them here.',
  );
  expect($$('#select-all, #deselect-all, #reset-filters')).toEqual([]);
  filter.click();
});

test('the sidebar menu shows the shortcuts beside the items, unless they are off', async () => {
  const { setConfig } = await import('../../src/ui/manager/registry');
  const button = $('.soroe-sidebar-head [aria-label="Settings"]');
  const parts = async (): Promise<string[]> => {
    button.click();
    await flush();
    const children = [...$('.soroe-sidebar-menu [role="menu"]').children];
    button.click();
    await flush();
    return children.map((el) => (el.matches('hr') ? '-' : el.textContent));
  };
  const all = await parts();
  // one line between the two groups, none before the first or for the addons' empty group
  expect(all.map((text) => text === '-').indexOf(true)).toBe(4);
  expect(all.filter((text) => text === '-')).toHaveLength(1);
  expect(all[0]).toBe('About soroe');
  expect(all[5]).toMatch(/^Show sidebar.*S$/u);
  setConfig({ enableShortcuts: false });
  const off = await parts();
  setConfig({ enableShortcuts: true });
  expect(off.slice(0, 5)).toEqual(['About soroe', 'Language', 'Theme', '-', 'Show sidebar']);
});
