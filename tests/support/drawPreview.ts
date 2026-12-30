/** The draw addon in a preview (happy-dom), for the tests of its tools and of its hands. */
import { beforeAll, beforeEach } from 'bun:test';

import type { Pen, Tool } from '#ui/pen';

import type { PreviewApi } from '../../src/previewApi';
import { PEN } from '../../src/ui/addons/draw/shared';
import { setupDom, waitFor } from './dom';

setupDom('<div id="storybook-root"><button id="save">Save</button></div>');

type Listener = (value?: unknown) => void;
const listeners: Record<string, Listener> = {};
/** What the preview told the manager. */
export const sent: unknown[][] = [];
export const forget = (): void => {
  sent.length = 0;
};
export const tell = (event: string, value?: unknown): void => listeners[event]?.(value);

type On = 'rendered' | 'docs' | 'cleanup';
const hooks: Partial<Record<On, Listener>> = {};
/** What the preview tells its addons. */
export const happens = (what: On, context: { id?: string; viewMode?: string }): void =>
  hooks[what]?.(context);

const { default: addon } = await import('../../src/ui/addons/draw/preview');
addon.setup?.({
  on: (event: string, fn: Listener) => {
    listeners[event] = fn;
  },
  emit: (...args: unknown[]) => {
    sent.push(args);
  },
  onStoryRendered: (fn: Listener) => {
    hooks.rendered = fn;
  },
  onDocsRendered: (fn: Listener) => {
    hooks.docs = fn;
  },
  onStoryCleanup: (fn: Listener) => {
    hooks.cleanup = fn;
  },
} as unknown as PreviewApi);

export const host = (): HTMLElement | null => document.querySelector('[data-soroe-draw]');
export const all = (selector: string): Element[] => [
  ...(host()?.shadowRoot?.querySelectorAll(selector) ?? []),
];
export const only = (selector: string): HTMLElement => {
  const [el] = all(selector);
  if (el === undefined) throw new Error(`no ${selector}`);
  return el as HTMLElement;
};
export const shapes = (): Element[] => all('.board > *');
export const paths = (): (string | null | undefined)[] =>
  shapes().map((el) => el.querySelector('path')?.getAttribute('d'));
export const field = (): HTMLTextAreaElement => only('textarea') as HTMLTextAreaElement;

export const take = (tool: Tool, pen: Partial<Pen> = {}): void =>
  tell(PEN, { tool, color: '#e5232e', width: 4, ...pen });

type Init = PointerEventInit & { x?: number; y?: number };
export function point(
  type: string,
  { x = 0, y = 0, ...init }: Init = {},
  on = only('.glass'),
): Event {
  const event = new PointerEvent(type, {
    bubbles: true,
    composed: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    pointerId: 1,
    pointerType: 'mouse',
    ...init,
  });
  on.dispatchEvent(event);
  return event;
}
export function drag(points: [number, number][], init: Init = {}): void {
  const [first = [0, 0], ...rest] = points;
  point('pointerdown', { x: first[0], y: first[1], ...init });
  rest.forEach(([x, y]) => {
    point('pointermove', { x, y, ...init });
  });
  const [x, y] = points.at(-1) ?? first;
  point('pointerup', { x, y, ...init });
}
export function press(
  key: string,
  init: KeyboardEventInit = {},
  on = only('.glass'),
): KeyboardEvent {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    composed: true,
    cancelable: true,
    ...init,
  });
  on.dispatchEvent(event);
  return event;
}

let story = 0;
export const currentStory = (): string => `story--${String(story)}`;

beforeAll(async () => {
  document.elementsFromPoint = () => [...document.querySelectorAll('#save')];
  HTMLElement.prototype.setPointerCapture = () => undefined;
  happens('rendered', { id: 'first--story', viewMode: 'story' });
  take('pen');
  await waitFor(() => host() !== null);
});

beforeEach(() => {
  happens('cleanup', { viewMode: 'story' });
  story += 1;
  happens('rendered', { id: `story--${String(story)}`, viewMode: 'story' });
  document.elementsFromPoint = () => [...document.querySelectorAll('#save')];
  take('pen');
  forget();
});
