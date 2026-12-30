/** The Elements panel's half in the canvas starts when the panel first asks for it (happy-dom). */
import { beforeAll, expect, test } from 'bun:test';

import type { PreviewApi } from '../../../../src/previewApi';
import type { StoryContext } from '../../../../src/shared/types';
import type { ElementsView } from '../../../../src/ui/addons/devtools/shared';
import { flush, setupDom, waitFor } from '../../../support/dom';
import { installCssom, useSheets } from './cssom';

setupDom('<div id="storybook-root"><p id="p">x</p></div>');

type Hook = (context?: StoryContext) => unknown;
const hooks: Record<string, Hook> = {};
const listeners = new Map<string, (payload: unknown) => void>();
const views: ElementsView[] = [];
const html: unknown[][] = [];
const contextOf = (viewMode: string, inspect: boolean): StoryContext =>
  ({
    id: 'a--b',
    title: 'A',
    name: 'B',
    globals: { inspect },
    viewMode,
    parameters: {},
  }) as unknown as StoryContext;
let current: StoryContext | undefined;

beforeAll(async () => {
  installCssom();
  useSheets([]);
  Object.assign(document, {
    getAnimations: () => [],
    elementFromPoint: () => document.querySelector('#p'),
  });
  const { default: addon } = await import('../../../../src/ui/addons/devtools/preview');
  addon.setup?.({
    emit: (event: string, ...payload: unknown[]) => {
      if (event === 'soroe/devtools/view') views.push(payload[0] as ElementsView);
      if (event === 'soroe/devtools/html') html.push(payload);
    },
    on: (event: string, fn: (payload: unknown) => void) => {
      listeners.set(event, fn);
    },
    currentContext: () => current,
    onStoryRendered: (fn: Hook) => {
      hooks['rendered'] = fn;
    },
    onStoryCleanup: (fn: Hook) => {
      hooks['cleanup'] = fn;
    },
    onDocsRendered: (fn: Hook) => {
      hooks['docs'] = fn;
    },
  } as unknown as PreviewApi);
});

const send = (event: string, payload: unknown): void => {
  listeners.get(`soroe/devtools/${event}`)?.(payload);
};
const box = (): Element | null => document.querySelector('[data-soroe-inspect]');
const move = (): void => {
  document
    .querySelector('#p')
    ?.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: 1, clientY: 1 }));
};

test('nothing is read before the panel is shown; then the box at the pointer goes with a chosen element', async () => {
  current = contextOf('story', true);
  hooks['rendered']?.(current);
  send('watch', false);
  send('act', { type: 'release' });
  await flush(80);
  expect(views).toEqual([]);

  send('watch', true);
  await waitFor(() => views.length > 0);
  move();
  expect(box()).not.toBeNull();
  await waitFor(() => views.at(-1)?.selected?.name === 'p#p');
  const node = views.at(-1)?.selected?.node;
  send('act', { type: 'select', node });
  await waitFor(() => views.at(-1)?.pinned === true);
  expect(box()).toBeNull();
  send('act', { type: 'readHtml', node });
  await waitFor(() => html.length > 0);
  expect(html).toEqual([[node, '<p id="p">x</p>']]);

  hooks['rendered']?.(contextOf('story', true));
  expect(box()).toBeNull();
  hooks['cleanup']?.();
  hooks['rendered']?.(contextOf('docs', true));
  hooks['docs']?.();
  expect(box()).toBeNull();
  send('watch', false);
  await flush(80);
  expect(views.at(-1)?.watched).toBe(false);
});
