/** The devtools addon in the toolbar and the panel (happy-dom). */
import { beforeAll, expect, test } from 'bun:test';

import type { ManagerContext, visiblePanels, visibleTools } from '../src/client/manager/registry';
import type { API } from '../src/manager';
import { flush, setupDom } from './dom';

setupDom();

let globals: Record<string, unknown> = { measureEnabled: true };
let storyGlobals: Record<string, unknown> = {};
let state: unknown;
let shortcut: (() => void) | undefined;
const listeners: Record<string, (value: unknown) => void> = {};
const api = {
  getGlobals: () => globals,
  getStoryGlobals: () => storyGlobals,
  getUserGlobals: () => globals,
  updateGlobals: (patch: Record<string, unknown>) => {
    globals = { ...globals, ...patch };
  },
  getAddonState: () => state,
  setAddonState: async (_id: string, next: unknown) => {
    state = next;
  },
  setAddonShortcut: async (_id: string, s: { action: () => void }) => {
    shortcut = s.action;
  },
  on: (event: string, fn: (value: unknown) => void) => {
    listeners[event] = fn;
  },
} as unknown as API;

const ctx = { storyId: 'a--b', viewMode: 'story', parameters: {} } as unknown as ManagerContext;
let registry: { visiblePanels: typeof visiblePanels; visibleTools: typeof visibleTools };

beforeAll(async () => {
  registry = await import('../src/client/manager/registry');
  const { loadAddons } = await import('../src/client/manager/storybookApi');
  await import('../src/addons/devtools/manager');
  loadAddons(api);
});

function tool(id: string): HTMLElement {
  const el = registry
    .visibleTools(ctx, 'start')
    .find((t) => t.id === `soroe/devtools/${id}`)
    ?.render(ctx);
  if (!(el instanceof HTMLElement)) throw new Error(`no tool ${id}`);
  document.body.replaceChildren(el);
  return el;
}

test('Inspect: the button and the shortcut toggle the global and turn Measure off', () => {
  tool('inspect').click();
  expect(globals).toMatchObject({ inspect: true, measureEnabled: false });
  expect(tool('inspect').getAttribute('aria-pressed')).toBe('true');
  shortcut?.();
  expect(globals['inspect']).toBe(false);
  storyGlobals = { inspect: false };
  shortcut?.();
  expect(globals['inspect']).toBe(false);
  storyGlobals = {};
});

test('Rendering: every choice goes into one global; the menu stays open, with its focus', async () => {
  const menu = (): HTMLDetailsElement => {
    const el = tool('rendering');
    if (!(el instanceof HTMLDetailsElement)) throw new Error('not a menu');
    return el;
  };
  const pick = (el: Element, index: number, value: string): void => {
    const select = el.querySelectorAll('select')[index];
    if (select === undefined) throw new Error('no select');
    select.focus();
    select.value = value;
    select.dispatchEvent(new Event('change'));
  };
  const first = menu();
  expect(first.querySelector('summary')?.classList.contains('is-active')).toBe(false);
  first.open = true;
  pick(first, 0, '"dark"');
  const second = menu();
  await flush();
  expect(second.open).toBe(true);
  expect(second.querySelector('summary')?.classList.contains('is-active')).toBe(true);
  pick(second, 1, '0');
  const box = menu().querySelector('input');
  if (box === null) throw new Error('no checkbox');
  box.checked = true;
  box.dispatchEvent(new Event('change'));
  expect(globals['rendering']).toEqual({
    colorScheme: 'dark',
    animationSpeed: 0,
    reducedMotion: 'reduce',
  });
  const on = menu().querySelector('input');
  expect(on?.checked).toBe(true);
  if (on !== null) on.checked = false;
  on?.dispatchEvent(new Event('change'));
  pick(menu(), 0, 'null');
  pick(menu(), 1, 'null');
  expect(globals['rendering']).toBeUndefined();
  const last = menu();
  globalThis.dispatchEvent(new Event('blur'));
  expect(last.open).toBe(false);
});

test('Console: lists messages, counts repeats, clears by button and with the story', () => {
  const panel = () =>
    registry.visiblePanels(ctx).find((p) => p.id === 'soroe/devtools/panel') ??
    (() => {
      throw new Error('no panel');
    })();
  const draw = (): HTMLElement => {
    const el = panel().render(ctx, document.body);
    if (!(el instanceof HTMLElement)) throw new Error('no content');
    return el;
  };
  const title = (): unknown => {
    const value = panel().title;
    return typeof value === 'function' ? value() : value;
  };
  expect(title()).toBe('Console');
  expect(draw().textContent).toContain('What the story writes');
  const say = (level: string, text: string): void => {
    listeners['soroe/devtools/console']?.([{ level, text }]);
  };
  say('warn', 'w');
  say('warn', 'w');
  say('log', 'w');
  expect(title()).toBe('Console (2)');
  expect([...draw().querySelectorAll('li')].map((li) => li.textContent)).toEqual([
    'warnw×2',
    'logw',
  ]);
  draw().querySelector('button')?.click();
  expect(title()).toBe('Console');
  say('error', 'e');
  listeners['storyChanged']?.(undefined);
  expect(title()).toBe('Console');
});
