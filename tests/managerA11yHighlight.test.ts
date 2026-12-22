/** Accessibility tab ↔ highlights, and the vision simulator tool (manager side). */
import { beforeAll, describe, expect, test } from 'bun:test';

import type { A11yViolation } from '../src/client/channel';
import {
  HIGHLIGHT,
  HIGHLIGHT_MENU_CLICK,
  REMOVE_HIGHLIGHT,
  SCROLL_INTO_VIEW,
} from '../src/highlightApi';
import { deliver, setupDom } from './dom';
import { $, $$, bootManager, entry, managerConfigScript, type Boot } from './managerBoot';

setupDom(managerConfigScript());

const STORY = entry('Button', 'Primary');
let boot: Boot;

const fromPreview = (data: Record<string, unknown>): void => deliver(data, boot.preview.win);
const events = (name: string): unknown[][] =>
  boot.preview.posted.flatMap((m) =>
    typeof m === 'object' && m !== null && 'event' in m && m.event === name && 'args' in m
      ? [m.args as unknown[]]
      : [],
  );
const violation = (id: string, targets: string[]): A11yViolation => ({
  id,
  impact: 'serious',
  help: `help ${id}`,
  helpUrl: `https://example.com/${id}`,
  nodes: targets.map((target) => ({ target, html: `<i class="${target}">` })),
});
const toggle = (): HTMLElement => $('.soroe-panel-body [aria-pressed]');

beforeAll(async () => {
  boot = await bootManager({ url: '/?path=/story/button--primary', entries: [STORY] });
  const tab = $$('.soroe-tab').find((t) => t.textContent.startsWith('Accessibility'));
  tab?.click();
});

describe('a11y highlights', () => {
  test('outlines violations only while the toggle is on', () => {
    fromPreview({
      type: 'a11yResults',
      id: STORY.id,
      mode: 'todo',
      violations: [violation('image-alt', ['.a', 'body']), violation('label', ['.b'])],
      passes: [],
      incomplete: [],
    });
    expect(events(HIGHLIGHT)).toHaveLength(0);
    expect(toggle().getAttribute('aria-label')).toBe(
      'Highlight elements with accessibility test results',
    );
    toggle().click();
    expect(toggle().getAttribute('aria-pressed')).toBe('true');
    expect(toggle().getAttribute('aria-label')).toBe('Hide accessibility test result highlights');
    const [options] = events(HIGHLIGHT).at(-1) ?? [];
    expect(options).toMatchObject({ id: 'storybook/a11y/others', selectors: ['.a', '.b'] });
    expect(options).toHaveProperty('menu.0.1', {
      id: 'violations.image-alt',
      iconLeft: 'info',
      iconRight: 'shareAlt',
      title: 'Learn how to resolve this violation',
      clickable: true,
      selectors: ['.a', 'body'],
    });
    // The same results again send nothing new.
    const before = events(HIGHLIGHT).length;
    fromPreview({
      type: 'a11yResults',
      id: STORY.id,
      mode: 'todo',
      violations: [violation('image-alt', ['.a', 'body']), violation('label', ['.b'])],
      passes: [],
      incomplete: [],
    });
    expect(events(HIGHLIGHT)).toHaveLength(before);
  });

  test('a menu click opens the violation in the tab', () => {
    fromPreview({
      type: 'addonEvent',
      event: HIGHLIGHT_MENU_CLICK,
      args: ['other/addon', 'violations.label', {}],
    });
    expect($$('.soroe-a11y-list > li.is-selected')).toHaveLength(0);
    fromPreview({
      type: 'addonEvent',
      event: HIGHLIGHT_MENU_CLICK,
      args: ['storybook/a11y/others', 'violations.label', {}],
    });
    expect($('.soroe-a11y-list > li.is-selected').dataset['rule']).toBe('label');
    fromPreview({
      type: 'addonEvent',
      event: HIGHLIGHT_MENU_CLICK,
      args: ['storybook/a11y/others', 'other.label', {}],
    });
    expect($('.soroe-a11y-list > li.is-selected').dataset['rule']).toBe('label');
  });

  test('passes and inconclusive checks have a list each, and are outlined there', () => {
    const tabs = (): string[] => $$('.soroe-panel-body [role="tab"]').map((b) => b.textContent);
    const open = (name: string): void =>
      $$('.soroe-panel-body [role="tab"]')
        .find((b) => b.textContent.startsWith(name))
        ?.click();
    const results = {
      type: 'a11yResults',
      id: STORY.id,
      mode: 'todo',
      violations: [violation('image-alt', ['.a', 'body']), violation('label', ['.b'])],
    };
    const passed = [
      { ...violation('button-name', ['.p']), impact: '' },
      { ...violation('list', ['.q', '.r']), impact: '' },
    ];
    fromPreview({ ...results, passes: passed, incomplete: [] });
    expect(tabs()).toEqual(['Violations2', 'Passes2', 'Inconclusive0']);
    open('Passes');
    expect($$('.soroe-a11y-list > li').map((li) => li.dataset['rule'])).toEqual([
      'button-name',
      'list',
    ]);
    expect($$('.soroe-a11y-list summary').map((s) => s.textContent)).toEqual([
      '1 element',
      '2 elements',
    ]);
    expect($$('.soroe-a11y-list .soroe-a11y-head .soroe-badge')).toHaveLength(0);
    const [options] = events(HIGHLIGHT).at(-1) ?? [];
    expect(options).toMatchObject({ selectors: ['.p', '.q', '.r'] });
    expect(options).toHaveProperty('menu.0.1.title', 'Show this check in the panel');
    open('Inconclusive');
    expect($('.soroe-panel-body .soroe-empty').textContent).toBe(
      'No inconclusive accessibility checks found.',
    );
    fromPreview({ ...results, passes: [], incomplete: [violation('color-contrast', ['.c'])] });
    expect($('.soroe-a11y-list > li').dataset['rule']).toBe('color-contrast');
    open('Passes');
    expect($('.soroe-panel-body .soroe-empty').textContent).toBe(
      'No passing accessibility checks found.',
    );
    // A click in the highlight menu goes to the list of that rule
    fromPreview({
      type: 'addonEvent',
      event: HIGHLIGHT_MENU_CLICK,
      args: ['storybook/a11y/others', 'violations.label', {}],
    });
    expect($('.soroe-panel-body [role="tab"][aria-selected="true"]').textContent).toBe(
      'Violations2',
    );
    expect($('.soroe-a11y-list > li.is-selected').dataset['rule']).toBe('label');
  });

  test('Jump to element scrolls the story to it', () => {
    const jump = $$('.soroe-a11y-nodes .soroe-btn').find(
      (b) => b.textContent === 'Jump to element',
    );
    jump?.click();
    expect(events(SCROLL_INTO_VIEW).at(-1)).toEqual(['.a']);
  });

  test('turning the toggle off removes the outlines', () => {
    const removes = events(REMOVE_HIGHLIGHT).length;
    toggle().click();
    expect(events(REMOVE_HIGHLIGHT).length).toBe(removes + 1);
    expect(toggle().getAttribute('aria-pressed')).toBe('false');
  });
});

describe('vision simulator', () => {
  test('sets and resets globals.vision', () => {
    const select = $('select[aria-label="Vision filter"]');
    expect([...select.querySelectorAll('option')].map((o) => o.textContent)).toContain(
      'Deuteranopia',
    );
    if (!(select instanceof HTMLSelectElement)) throw new Error('not a select');
    select.value = 'deuteranopia';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    expect(boot.preview.posted.at(-1)).toMatchObject({
      type: 'setGlobals',
      globals: { vision: 'deuteranopia' },
    });
    select.value = '';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    expect(boot.preview.posted.at(-1)).toMatchObject({ type: 'setGlobals' });
  });

  test('a story that sets vision locks the tool', () => {
    fromPreview({
      type: 'storyPrepared',
      id: STORY.id,
      args: {},
      initialArgs: {},
      argTypes: {},
      parameters: {},
      storyGlobals: { vision: 'blurred' },
    });
    const select = $('select[aria-label="Vision filter set by story globals"]');
    expect(select.hasAttribute('disabled')).toBe(true);
    expect(select.closest('label')?.getAttribute('title')).toBe(
      'Vision filter set by story globals',
    );
  });
});
