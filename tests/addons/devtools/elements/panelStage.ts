/** The Elements panel in a manager that writes down what is done to it (happy-dom), for its tests. */
import { beforeAll, beforeEach } from 'bun:test';

import type { ElementsView, HtmlEdit, StyleEdit } from '../../../../src/addons/devtools/shared';
import type {
  ManagerContext,
  visiblePanels,
  visibleTools,
} from '../../../../src/client/manager/registry';
import type { API } from '../../../../src/manager';
import { flush, setupDom } from '../../../dom';
import { installCssom } from './cssom';

setupDom('<div id="app"></div>');

export const PANEL = 'soroe/devtools/elements';
type Position = 'bottom' | 'right';
/** What the manager would hold, and what the panel did to it. */
export const manager = {
  state: { panelPosition: 'bottom' as Position },
  globals: {} as Record<string, unknown>,
  /** The settings of the story, as Controls has them. */
  args: { label: 'Save' } as Record<string, unknown>,
  initialArgs: { label: 'Save' } as Record<string, unknown>,
  /** Which settings were put back, `all` for every one. */
  reset: [] as (string[] | 'all')[],
  open: true,
  tab: 'controls',
  sent: [] as [event: string, payload: unknown][],
  refreshed: 0,
  /** The room that the views have. */
  size: { width: 1200, height: 400 },
};
const listeners = new Map<string, ((...args: unknown[]) => void)[]>();
const api = {
  getCurrentStoryData: () => ({
    title: 'A',
    name: 'B',
    args: manager.args,
    initialArgs: manager.initialArgs,
  }),
  resetStoryArgs: (_story: unknown, names?: string[]) => {
    manager.reset.push(names ?? 'all');
  },
  getGlobals: () => manager.globals,
  getStoryGlobals: () => ({}),
  getUserGlobals: () => manager.globals,
  updateGlobals: (patch: Record<string, unknown>) => {
    manager.globals = { ...manager.globals, ...patch };
  },
  getAddonState: () => undefined,
  setAddonState: async () => undefined,
  setAddonShortcut: async () => undefined,
  on: (event: string, fn: (...args: unknown[]) => void) => {
    listeners.set(event, [...(listeners.get(event) ?? []), fn]);
  },
  emit: (event: string, payload: unknown) => {
    manager.sent.push([event.replace('soroe/devtools/', ''), payload]);
  },
  refresh: () => {
    manager.refreshed += 1;
  },
  getIsPanelShown: () => manager.open,
  togglePanel: (on: boolean) => {
    manager.open = on;
  },
  getSelectedPanel: () => manager.tab,
  setSelectedPanel: (id: string) => {
    manager.tab = id;
  },
  togglePanelPosition: (position: Position) => {
    manager.state.panelPosition = position;
  },
} as unknown as API;

const ctx = {
  storyId: 'a--b',
  viewMode: 'story',
  parameters: {},
} as unknown as ManagerContext;
let registry: { visiblePanels: typeof visiblePanels; visibleTools: typeof visibleTools };

beforeAll(async () => {
  installCssom();
  Element.prototype.scrollIntoView = () => undefined;
  Object.defineProperties(HTMLElement.prototype, {
    clientWidth: { configurable: true, get: () => manager.size.width },
    clientHeight: { configurable: true, get: () => manager.size.height },
  });
  const shared = await import('../../../../src/client/manager/state');
  manager.state = shared.state;
  registry = await import('../../../../src/client/manager/registry');
  const { loadAddons } = await import('../../../../src/client/manager/storybookApi');
  await import('../../../../src/addons/devtools/manager');
  loadAddons(api);
});

export const tell = async (event: string, ...args: unknown[]): Promise<void> => {
  listeners.get(event)?.forEach((fn) => {
    fn(...args);
  });
  await flush();
};
const VIEW: ElementsView = {
  watched: true,
  pinned: true,
  nodes: [
    {
      id: 'n1',
      title: '<div>',
      tag: 'div',
      attrs: [
        ['class', 'a'],
        ['hidden', ''],
      ],
      children: [
        { id: 'n2', title: 'words', attrs: [], text: 'words' },
        { id: 'n3', title: '<b>x', tag: 'b', attrs: [], text: 'x' },
      ],
    },
    { id: 'n4', title: '<ul>', tag: 'ul', attrs: [], children: [] },
  ],
  expanded: ['n1'],
  selected: {
    node: 'n1',
    name: 'div.a',
    size: '10 × 20',
    variables: ['--gap'],
    rules: [
      { id: 'r1', context: [], source: '', declarations: [] },
      {
        id: 'r2',
        selector: '.a',
        context: ['@media print'],
        source: 'a.css',
        declarations: [
          { prop: 'padding', value: '8px 16px', over: false },
          { prop: 'color', value: 'red', over: true, edit: 'edit-1' },
        ],
      },
      {
        id: 'r3',
        selector: 'body',
        context: [],
        source: 'a.css',
        from: 'body',
        declarations: [{ prop: 'cursor', value: 'default', over: false }],
      },
    ],
  },
  edits: [],
};
export const STYLE_EDIT: StyleEdit = {
  kind: 'style',
  id: 'edit-1',
  where: '.a',
  context: [],
  source: 'a.css',
  prop: 'color',
  before: 'blue',
  after: 'red',
};
export const HTML_EDIT: HtmlEdit = {
  kind: 'html',
  id: 'edit-2',
  where: 'b',
  before: '<b>y</b>',
  after: '<b>x</b>',
  story: 'A / B',
};

export const show = async (view: Partial<ElementsView> = {}): Promise<void> =>
  tell('soroe/devtools/view', { ...VIEW, ...view });
export const panel = (): HTMLElement => {
  const el = registry
    .visiblePanels(ctx)
    .find(({ id }) => id === PANEL)
    ?.render(ctx, document.body);
  if (!(el instanceof HTMLElement)) throw new Error('no panel');
  if (!el.isConnected) document.body.append(el);
  return el;
};
export const inspectTool = (): HTMLElement => {
  const el = registry
    .visibleTools(ctx, 'start')
    .find(({ id }) => id === 'soroe/devtools/inspect')
    ?.render(ctx);
  if (!(el instanceof HTMLElement)) throw new Error('no Inspect');
  return el;
};
export const editsTool = (): unknown =>
  registry
    .visibleTools(ctx, 'start')
    .find(({ id }) => id === 'soroe/devtools/edits')
    ?.render(ctx);
export const named = (name: string): HTMLElement => {
  const found = [...panel().querySelectorAll<HTMLElement>('button, input, textarea')].find(
    (el) => el.getAttribute('aria-label') === name || el.textContent.trim() === name,
  );
  if (found === undefined) throw new Error(`no ${name}`);
  return found;
};
export const press = async (name: string): Promise<void> => {
  named(name).click();
  await flush();
};
export const field = (name: string): HTMLInputElement => {
  const el = named(name);
  if (!(el instanceof HTMLInputElement)) throw new Error(`${name} is no field`);
  return el;
};
export const type = async (name: string, value: string): Promise<void> => {
  const el = field(name);
  el.focus();
  el.value = value;
  el.dispatchEvent(new InputEvent('input', { bubbles: true }));
  await flush();
};
export const key = async (
  el: Element,
  name: string,
  more: KeyboardEventInit = {},
): Promise<void> => {
  el.dispatchEvent(
    new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...more }),
  );
  await flush();
};
export const line = (at: number): HTMLElement => {
  const el = [...panel().querySelectorAll<HTMLElement>('[data-node]')][at];
  if (el === undefined) throw new Error(`no line ${String(at)}`);
  return el;
};
/** Presses a part of a line: `text`, `value class`. */
export const pressPart = async (at: number, part: string): Promise<void> => {
  const el = line(at).querySelector<HTMLElement>(`[data-part="${part}"]`);
  if (el === null) throw new Error(`no ${part}`);
  el.click();
  await flush();
};
/** What was manager.sent since the last time, apart from the marks on the canvas. */
export const actions = (): unknown[] => {
  const out = manager.sent
    .filter(([event]) => event === 'act')
    .map(([, payload]) => payload)
    .filter((payload) => !JSON.stringify(payload).includes('"point"'));
  manager.sent = [];
  return out;
};

beforeEach(async () => {
  panel();
  await show();
  manager.sent = [];
});

/** The title of the panel's tab. */
export const titleNow = (): unknown => {
  const value = registry.visiblePanels(ctx).find(({ id }) => id === PANEL)?.title;
  return typeof value === 'function' ? value() : value;
};
