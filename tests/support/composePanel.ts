/** The Compose panel on a page (happy-dom), for its tests: a canvas and a dev server that the test plays. */
import { beforeAll, beforeEach } from 'bun:test';

import { readScreen } from '../../packages/addon-compose/src/file';
import type { Draft, Drawn, PartInfo } from '../../packages/addon-compose/src/shared';
import type { API } from '../../src/manager';
import type { ManagerContext, visiblePanels as VisiblePanels } from '../../src/ui/manager/registry';
import { setupDom } from './dom';

export const ID = 'soroe/compose/panel';
export const E = (name: string): string => `soroe/compose/${name}`;
export const FILE = {
  title: 'Pages/Home',
  root: {
    layout: 'column',
    children: [
      { layout: 'heading', props: { text: 'Hi' } },
      { story: 'card--plain' },
      { story: 'tag--new' },
    ],
  },
};
export const info = (over: Partial<PartInfo>): PartInfo => ({
  name: 'Tag',
  fields: [],
  values: {},
  holds: false,
  customRender: false,
  ...over,
});
export const PARTS = {
  'card--plain': info({ name: 'Card', holds: true }),
  'tag--new': info({
    fields: [
      { name: 'text', kind: 'text' },
      { name: 'size', kind: 'number' },
      { name: 'tone', kind: 'select', options: ['info', 2, true] },
      { name: 'pill', kind: 'boolean' },
      { name: 'data', kind: 'json' },
    ],
    values: { text: 'New', size: 1, tone: 'info', pill: true, data: { a: 1 } },
  }),
};

/** What the test sets and reads: the screen that is open, what the panel sent, what it copied. */
export const at: { key: string | undefined; sent: unknown[][]; copied: string[] } = {
  key: 'home',
  sent: [],
  copied: [],
};
let count = 0;
let shown: (now: boolean) => void = () => undefined;
/** The panel came to the page, or left it. */
export const tellShown = (now: boolean): void => {
  shown(now);
};
const listeners: Record<string, (...args: never[]) => void> = {};
const api = {
  getCurrentParameter: () => (at.key === undefined ? undefined : { key: at.key }),
  getData: (id: string) => ({ tags: id.endsWith('--screen') ? ['dev', 'screen'] : ['dev'] }),
  on: (event: string, fn: (...args: never[]) => void) => {
    listeners[event] = fn;
  },
  emit: (...args: unknown[]) => {
    at.sent.push(args);
  },
} as unknown as API;
const ctx = (storyId: string): ManagerContext =>
  ({ storyId, viewMode: 'story', parameters: {} }) as unknown as ManagerContext;
let visiblePanels: typeof VisiblePanels;

export function panel(): HTMLElement {
  const el = visiblePanels(ctx('pages-home--screen'))
    .find((p) => p.id === ID)
    ?.render(ctx('pages-home--screen'), document.body);
  if (!(el instanceof HTMLElement)) throw new Error('no panel');
  if (!el.isConnected) document.body.replaceChildren(el);
  return el;
}
export const emit = (event: string, payload: unknown): void => {
  (listeners[E(event)] as ((payload: unknown) => void) | undefined)?.(payload);
};
/** What the canvas says after it drew `root` (the file, unless a draft is given). */
export function canvasDrew(over: Partial<Drawn> = {}): void {
  const { title, root } = readScreen(FILE);
  const drawn: Drawn = {
    key: at.key ?? '',
    title,
    saved: root,
    root,
    parts: PARTS,
    palette: [
      { id: 'card--plain', title: 'Parts/Card', name: 'Plain' },
      { id: 'tag--new', title: 'Parts/Tag', name: 'New' },
      { id: 'tag--sale', title: 'Parts/Tag', name: 'Sale' },
    ],
    code: '<Code />',
    editing: false,
    ...over,
  };
  emit('drawn', JSON.stringify(drawn));
}
export const drafts = (): Draft[] =>
  at.sent
    .filter(([event]) => event === E('draft'))
    .map(([, text]) => JSON.parse(String(text)) as Draft);
export const lastDraft = (): Draft => {
  const draft = drafts().at(-1);
  if (draft === undefined) throw new Error('no draft was sent');
  return draft;
};
/** The canvas draws what it was told, and says so. */
export function settle(): void {
  const { root, editing } = lastDraft();
  canvasDrew({ root, editing });
}
export const section = (name: string): HTMLElement => {
  const found = panel().querySelector<HTMLElement>(`section[aria-label="${name}"]`);
  if (found === null) throw new Error(`no section ${name}`);
  return found;
};
export const button = (name: string, root: ParentNode = panel()): HTMLButtonElement => {
  const found = [...root.querySelectorAll('button')].find(
    (b) => (b.getAttribute('aria-label') ?? b.textContent) === name,
  );
  if (found === undefined) throw new Error(`no button ${name}`);
  return found;
};
export const layers = (): string[] =>
  [...section('On the screen').querySelectorAll('ul button')].map(
    (b) => `${b.getAttribute('aria-current') === 'true' ? '*' : ''}${b.textContent}`,
  );
/** A field of the props, as the kind of control that the test expects. */
// oxlint-disable-next-line typescript/no-unnecessary-type-parameters -- 試験が、欲しい部品の型を言う
export const field = <T extends HTMLElement = HTMLInputElement>(name: string): T => {
  const found = panel().querySelector<T>(`#soroe-compose-${name}`);
  if (found === null) throw new Error(`no field ${name}`);
  return found;
};
export const type = (el: HTMLInputElement | HTMLTextAreaElement, value: string): void => {
  el.focus();
  el.value = value;
  el.dispatchEvent(new Event('input', { bubbles: true }));
};
export const status = (): string => panel().querySelector('[role="status"]')?.textContent ?? '';

/** Every test has a screen of its own: the panel keeps the steps of each. */
export function setupPanel(): void {
  setupDom();
  beforeAll(async () => {
    ({ visiblePanels } = await import('../../src/ui/manager/registry'));
    const { register } = await import('../../packages/addon-compose/src/manager');
    // The page of the test has no layout: the test says when the panel is in view
    Object.assign(globalThis, {
      IntersectionObserver: class {
        constructor(tell: (entries: { isIntersecting: boolean }[]) => void) {
          shown = (now) => {
            tell([{ isIntersecting: now }]);
          };
        }
        observe(): void {
          // nothing to look at
        }
      },
    });
    register(api);
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: (text: string) => {
          at.copied.push(text);
          return Promise.resolve();
        },
      },
      configurable: true,
    });
  });
  beforeEach(() => {
    count += 1;
    at.key = `home${String(count)}`;
    shown(false);
    at.sent = [];
    at.copied = [];
  });
}

/** The panel with the screen of the file, as the canvas drew it. */
export function open(): void {
  panel();
  canvasDrew();
  at.sent = [];
}

export const panelIds = (story: string): string[] => visiblePanels(ctx(story)).map((p) => p.id);
export const panelTitle = (): unknown =>
  visiblePanels(ctx('pages-home--screen')).find((p) => p.id === ID)?.title;
