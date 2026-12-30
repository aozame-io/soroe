/** Preact / hono/jsx stories follow Bun's React Fast Refresh updates (src/story/run/refresh.ts). */
import { afterEach, expect, test } from 'bun:test';

import type { StoryContext } from '../../src/shared/types';
import { prepareStory } from '../../src/story/run/compose';
import { bridgeFastRefresh, latestComponent } from '../../src/story/run/refresh';

const HOOK = '__REACT_DEVTOOLS_GLOBAL_HOOK__';
const LATEST = Symbol.for('soroe.latestComponent');

afterEach(() => {
  Reflect.deleteProperty(globalThis, HOOK);
  Reflect.deleteProperty(globalThis, LATEST);
});

test('without the Fast Refresh runtime nothing is bridged and components stay as they are', () => {
  const Comp = () => 'old';
  expect(bridgeFastRefresh(() => undefined)).toBe(false);
  Reflect.set(globalThis, HOOK, { inject: 1 });
  expect(bridgeFastRefresh(() => undefined)).toBe(false);
  Reflect.set(globalThis, HOOK, 'nope');
  expect(bridgeFastRefresh(() => undefined)).toBe(false);
  expect(latestComponent(Comp)).toBe(Comp);
});

test('registers like a renderer: refreshes after updates and maps components to their newest version', () => {
  // What react-refresh's injectIntoGlobalHook leaves on the hook (simplified)
  const renderers: Record<string, unknown>[] = [];
  const roots: unknown[] = [];
  Reflect.set(globalThis, HOOK, {
    inject(renderer: Record<string, unknown>) {
      renderers.push(renderer);
      return renderers.length;
    },
    onCommitFiberRoot(id: number, root: unknown) {
      roots.push([id, root]);
    },
  });
  let refreshed = 0;
  expect(
    bridgeFastRefresh(() => {
      refreshed += 1;
    }),
  ).toBe(true);
  expect(roots).toHaveLength(1);
  const renderer = renderers[0] ?? {};
  const Old = () => 'old';
  const New = () => 'new';
  // Before the runtime hands over its resolver, components map to themselves.
  expect(latestComponent(Old)).toBe(Old);
  const call = (name: string, ...args: unknown[]): unknown =>
    Reflect.apply(renderer[name] as (...a: unknown[]) => unknown, undefined, args);
  call('setRefreshHandler', (type: unknown) => (type === Old ? { current: New } : undefined));
  call('scheduleRefresh', roots[0], {});
  expect(refreshed).toBe(1);
  expect(latestComponent(Old)).toBe(New);
  expect(latestComponent(New)).toBe(New);
  expect(call('scheduleRoot')).toBeUndefined();
  expect(call('findHostInstancesForRefresh')).toEqual(new Set());
  // The default render of a story uses the newest component.
  const story = prepareStory('A', {}, { title: 'A', component: Old }, {}, 'A', {
    defaultRender: (component) => (component as () => string)(),
  });
  expect(story.unboundStoryFn({ args: {} } as unknown as StoryContext)).toBe('new');
});
