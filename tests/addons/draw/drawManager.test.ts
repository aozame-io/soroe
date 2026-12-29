/** The draw addon in the manager: the button, the bar and what they tell the preview (happy-dom). */
import { beforeAll, beforeEach, expect, test } from 'bun:test';

import { ACT, CAN, CLOSE, PEN, READY } from '../../../src/addons/draw/shared';
import type { ManagerContext, visibleTools } from '../../../src/client/manager/registry';
import type { API } from '../../../src/manager';
import { flush, setupDom } from '../../dom';

setupDom('<div id="app"></div>');

type Listener = (value?: unknown) => void;
const listeners: Record<string, Listener> = {};
let sent: unknown[][] = [];
let shortcut: (() => void) | undefined;
const api = {
  setAddonShortcut: async (_id: string, s: { action: () => void }) => {
    shortcut = s.action;
  },
  on: (event: string, fn: Listener) => {
    listeners[event] = fn;
  },
  emit: (...args: unknown[]) => {
    sent.push(args);
  },
  refresh: () => undefined,
} as unknown as API;

const ctx = { storyId: 'a--b', viewMode: 'docs', parameters: {} } as unknown as ManagerContext;
let tools: typeof visibleTools;

beforeAll(async () => {
  ({ visibleTools: tools } = await import('../../../src/client/manager/registry'));
  const { loadAddons } = await import('../../../src/client/manager/storybookApi');
  await import('../../../src/addons/draw/manager');
  loadAddons(api);
});

const bar = (): HTMLElement | null => document.querySelector('[aria-label="Drawing tools"]');
const tool = (): HTMLElement => {
  const el = tools(ctx, 'start')
    .find(({ id }) => id === 'soroe/draw/tool')
    ?.render(ctx);
  if (!(el instanceof HTMLElement)) throw new Error('no tool');
  return el;
};
const button = (name: string): HTMLButtonElement => {
  const el = bar()?.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`);
  if (!el) throw new Error(`no button ${name}`);
  return el;
};
const pressed = (): (string | null)[] =>
  [...(bar()?.querySelectorAll('[aria-pressed="true"]') ?? [])].map((el) =>
    el.getAttribute('aria-label'),
  );
const key = (el: Element, init: KeyboardEventInit): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
  el.dispatchEvent(event);
  return event;
};

beforeEach(() => {
  if (bar() !== null) listeners[CLOSE]?.();
  sent = [];
});

test('the button works on a docs page too: it opens the bar with a red pen, and closes it', () => {
  expect(tool().getAttribute('aria-pressed')).toBe('false');
  tool().click();
  expect(sent).toEqual([[PEN, { tool: 'pen', color: '#e5232e', width: 4 }]]);
  expect(tool().getAttribute('aria-pressed')).toBe('true');
  expect(pressed()).toEqual(['Pen', 'Red', 'Medium']);
  sent = [];
  shortcut?.();
  expect(bar()).toBeNull();
  expect(sent).toEqual([[PEN, undefined]]);
});

test('the bar changes one thing of the pen at a time, and keeps its buttons', () => {
  tool().click();
  const line = button('Line');
  line.click();
  button('Blue').click();
  button('Thick').click();
  expect(sent.at(-1)).toEqual([PEN, { tool: 'line', color: '#1a73e8', width: 8 }]);
  expect(pressed()).toEqual(['Line', 'Blue', 'Thick']);
  expect(button('Line')).toBe(line);
  // A preview that started anew is told again
  sent = [];
  listeners[READY]?.();
  expect(sent).toEqual([[PEN, { tool: 'line', color: '#1a73e8', width: 8 }]]);
  button('Pen').click();
  button('Red').click();
  button('Medium').click();
});

test('undo, redo and erasing everything go to the preview, and show whether they can', () => {
  tool().click();
  expect(button('Undo').getAttribute('aria-disabled')).toBe('true');
  listeners[CAN]?.({ undo: true, redo: false, clear: true });
  expect(
    ['Undo', 'Redo', 'Erase everything'].map((name) => button(name).getAttribute('aria-disabled')),
  ).toEqual(['false', 'true', 'false']);
  sent = [];
  button('Undo').click();
  button('Redo').click();
  button('Erase everything').click();
  expect(sent).toEqual([
    [ACT, 'undo'],
    [ACT, 'redo'],
    [ACT, 'clear'],
  ]);
});

test('the keys for undo work while drawing, but not in a field', () => {
  expect(key(document.body, { key: 'z', ctrlKey: true }).defaultPrevented).toBe(false);
  tool().click();
  sent = [];
  expect(key(document.body, { key: 'z', ctrlKey: true }).defaultPrevented).toBe(true);
  key(document.body, { key: 'Z', metaKey: true, shiftKey: true });
  key(document.body, { key: 'y', ctrlKey: true });
  key(document.body, { key: 'z' });
  key(document.body, { key: 'z', ctrlKey: true, altKey: true });
  const field = document.createElement('input');
  document.body.append(field);
  key(field, { key: 'z', ctrlKey: true });
  field.remove();
  expect(sent).toEqual([
    [ACT, 'undo'],
    [ACT, 'redo'],
    [ACT, 'redo'],
  ]);
});

test('Escape in the bar closes it and gives the focus back to the button', () => {
  const el = tool();
  document.body.append(el);
  el.click();
  const event = key(button('Pen'), { key: 'Escape' });
  expect(event.defaultPrevented).toBe(true);
  expect(bar()).toBeNull();
  expect(document.activeElement).toBe(el);
  key(document.body, { key: 'Escape' });
  el.remove();
});

test('closed while its button is in the box of more tools, the focus goes to the button of that box', () => {
  const el = tool();
  const more = document.createElement('button');
  more.dataset['moreTools'] = '';
  document.body.append(el, more);
  el.click();
  el.checkVisibility = () => false;
  key(button('Pen'), { key: 'Escape' });
  expect(document.activeElement).toBe(more);
  el.remove();
  more.remove();
});

test('the colors and widths open in a narrow bar', () => {
  tool().click();
  key(button('Pen'), { key: 'Enter' });
  const more = button('Color and thickness');
  expect(more.getAttribute('aria-expanded')).toBe('false');
  more.click();
  expect([more.getAttribute('aria-expanded'), bar()?.matches('[data-open]')]).toEqual([
    'true',
    true,
  ]);
  more.click();
  expect([more.getAttribute('aria-expanded'), bar()?.matches('[data-open]')]).toEqual([
    'false',
    false,
  ]);
});

const ownLayer = (): HTMLElement | null => document.querySelector('[data-soroe-draw][data-within]');
const glassTool = (): string | undefined =>
  ownLayer()?.shadowRoot?.querySelector<HTMLElement>('.glass')?.dataset['tool'];
const settle = async (): Promise<void> => {
  await import('#ui/draw');
  await flush();
};

test('on the grid the catalog holds the drawing itself, and the preview is told to put the pen away', async () => {
  const { state } = await import('../../../src/client/manager/state');
  const before = state.page;
  state.page = '/grid/';
  try {
    expect((tool() as HTMLButtonElement).disabled).toBe(false);
    shortcut?.();
    await settle();
    expect(sent).toEqual([[PEN, undefined]]);
    expect(glassTool()).toBe('pen');
    // Leaving the grid: the pen goes to the preview, and the catalog's own layer is put away
    state.page = before;
    tool();
    expect(sent.at(-1)).toEqual([PEN, { tool: 'pen', color: '#e5232e', width: 4 }]);
    expect(ownLayer()).toBeNull();
  } finally {
    state.page = before;
    if (bar() !== null) shortcut?.();
  }
});

test('on a page without a toolbar a button in its corner opens the tools, and the bar lies on the page', async () => {
  const { state } = await import('../../../src/client/manager/state');
  const { pageView } = await import('../../../src/client/manager/ui');
  const corner = (): HTMLElement | null =>
    document.querySelector<HTMLElement>('#app > div > [data-draw-tool]');
  document.querySelector('#app')?.append(pageView);
  state.page = '/review/';
  try {
    tool(); // the catalog draws its screen anew when a page opens
    expect(corner()?.getAttribute('aria-label')).toBe('Draw [D]');
    corner()?.click();
    await settle();
    expect(sent).toEqual([[PEN, undefined]]);
    expect(glassTool()).toBe('pen');
    expect([bar()?.parentElement, bar()?.style.position, corner()]).toEqual([
      pageView.parentElement,
      'fixed',
      null,
    ]);
    // Back on a story: the bar is above the canvas again, and the pen goes to the preview
    state.page = undefined;
    tool();
    expect(sent.at(-1)).toEqual([PEN, { tool: 'pen', color: '#e5232e', width: 4 }]);
    expect([bar()?.style.position, ownLayer(), corner()]).toEqual(['', null, null]);
  } finally {
    state.page = undefined;
    if (bar() !== null) shortcut?.();
    pageView.remove();
  }
});

test('in a comparison the catalog holds the drawing too: both versions lie under it', async () => {
  const { state } = await import('../../../src/client/manager/state');
  state.compare = 'slider';
  state.viewMode = 'story';
  try {
    shortcut?.();
    await settle();
    expect(sent).toEqual([[PEN, undefined]]);
    expect(glassTool()).toBe('pen');
    button('Undo').click();
    expect(sent.filter(([event]) => event === ACT)).toEqual([]);
    key(document.body, { key: 'Escape' });
    expect([bar(), ownLayer()]).toEqual([null, null]);
  } finally {
    state.compare = undefined;
    if (bar() !== null) shortcut?.();
  }
});

test('every tool has its name, and choosing it tells the preview which one', () => {
  tool().click();
  const names = [...(bar()?.querySelectorAll('[aria-label="Tools"] button') ?? [])].map((el) =>
    el.getAttribute('aria-label'),
  );
  const ids = ['none', 'laser', 'pen', 'line', 'arrow', 'rectangle', 'ellipse', 'text', 'eraser'];
  expect(names).toEqual([
    'Use the page',
    'Laser pointer',
    'Pen',
    'Line',
    'Arrow',
    'Rectangle',
    'Ellipse',
    'Text',
    'Eraser',
  ]);
  names.forEach((name, i) => {
    sent = [];
    button(name ?? '').click();
    expect(sent).toEqual([[PEN, { tool: ids[i], color: '#e5232e', width: 4 }]]);
    expect(pressed()).toEqual([name, 'Red', 'Medium']);
  });
});

test('the buttons that do something once are not on or off', () => {
  tool().click();
  ['Undo', 'Redo', 'Erase everything', 'Color and thickness'].forEach((name) => {
    expect(button(name).hasAttribute('aria-pressed')).toBe(false);
  });
});
