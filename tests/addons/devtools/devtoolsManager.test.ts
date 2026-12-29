/** The devtools addon in the toolbar and the panel (happy-dom). */
import { beforeAll, expect, test } from 'bun:test';

import type {
  ManagerContext,
  visiblePanels,
  visibleTools,
} from '../../../src/client/manager/registry';
import type { API } from '../../../src/manager';
import { flush, setupDom } from '../../dom';

setupDom('<div id="app"></div>');

let globals: Record<string, unknown> = { measureEnabled: true };
let storyGlobals: Record<string, unknown> = {};
let state: unknown;
let shortcut: (() => void) | undefined;
const listeners = new Map<string, ((value: unknown) => void)[]>();
const tell = (event: string, value?: unknown): void => {
  listeners.get(event)?.forEach((fn) => {
    fn(value);
  });
};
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
    listeners.set(event, [...(listeners.get(event) ?? []), fn]);
  },
  emit: () => undefined,
  refresh: () => undefined,
  getIsPanelShown: () => true,
  togglePanel: () => undefined,
  getSelectedPanel: () => 'controls',
  setSelectedPanel: () => undefined,
  togglePanelPosition: () => undefined,
} as unknown as API;

const ctx = { storyId: 'a--b', viewMode: 'story', parameters: {} } as unknown as ManagerContext;
let registry: { visiblePanels: typeof visiblePanels; visibleTools: typeof visibleTools };

beforeAll(async () => {
  registry = await import('../../../src/client/manager/registry');
  const { loadAddons } = await import('../../../src/client/manager/storybookApi');
  await import('../../../src/addons/devtools/manager');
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
  expect(first.querySelector('summary')?.classList.contains('soroe-toolbar-is-active')).toBe(false);
  first.open = true;
  pick(first, 0, '"dark"');
  const second = menu();
  await flush();
  expect(second.open).toBe(true);
  // It does not come in again under the pointer, only the next time it is opened
  const list = second.lastElementChild;
  if (!(list instanceof HTMLElement)) throw new Error('no list');
  expect(list.style.transition).toBe('none');
  expect(second.querySelector('summary')?.classList.contains('soroe-toolbar-is-active')).toBe(true);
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

test('Rendering: zoom and text size offer the steps of real browsers and devices', () => {
  const row = (label: string): HTMLSelectElement => {
    const field = [...tool('rendering').querySelectorAll('label')].find((el) =>
      el.textContent.startsWith(label),
    );
    const select = field?.querySelector('select');
    if (!(select instanceof HTMLSelectElement)) throw new Error(`no ${label}`);
    return select;
  };
  const choose = (label: string, group: string, title: string): void => {
    const select = row(label);
    const option = [...select.querySelectorAll('optgroup')]
      .find((el) => el.label.startsWith(group))
      ?.querySelectorAll('option');
    const found = [...(option ?? [])].find((el) => el.textContent === title);
    if (found === undefined) throw new Error(`no ${title} for ${group}`);
    select.value = found.value;
    select.dispatchEvent(new Event('change'));
  };
  const titles = (label: string): string[] =>
    [...row(label).querySelectorAll('option')].map((el) => el.textContent);
  choose('Browser zoom', 'Firefox', '120%');
  choose('Text size', 'Chrome', '125% (20px)');
  expect(globals['rendering']).toEqual({ browserZoom: 1.2, textScale: 1.25 });
  // One way of enlarging text takes the place of the other
  choose('Text size', 'Android', '200%');
  expect(globals['rendering']).toEqual({ browserZoom: 1.2, textZoom: 2 });
  choose('Text size', 'iPhone', '312% (53pt)');
  expect(globals['rendering']).toEqual({ browserZoom: 1.2, textScale: 3.1176 });
  // A size that only a link or a story gives is offered too
  expect(titles('Text size')).not.toContain('160%');
  globals = { rendering: { browserZoom: 1.5, textZoom: 1.6 } };
  expect(titles('Text size').slice(0, 2)).toEqual(['100%', '160%']);
  expect(titles('Browser zoom').slice(0, 2)).toEqual(['100%', '25%']);
  globals = {};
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
    tell('soroe/devtools/console', [{ level, text }]);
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
  tell('storyChanged');
  expect(title()).toBe('Console');
});
