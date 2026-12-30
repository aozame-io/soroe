/**
 * What every meta-framework adapter shares, in the preview (browser):
 *
 * - the adapter's renderer wraps a built-in one and calls `enterStory` before each render,
 *   so the mocked framework modules (router, navigation, environment...) read the story's
 *   `parameters.<framework>` without the user adding a decorator;
 * - mocked functions (`router.push`, `goto`, `navigateTo`...) are `fn()` spies that also
 *   show up in the Actions panel, and can be asserted in `play`.
 */
import { send } from '../../shared/channel/channel';
import { actionLog } from '../../shared/channel/serialize';
import { isRecord } from '../../shared/guards';
import type { Parameters, RendererModule, StoryContext } from '../../shared/types';
import { fn, type Mock } from '../../story/testing/fn';
import { type MockInstance, onMockCall } from '../../story/testing/spy';

type Current = { id: string; parameters: Parameters };

let current: Current = { id: '', parameters: {} };
const spies = new Set<MockInstance>();
const listeners = new Set<() => void>();

/** Records the story about to render and clears the calls of every mock from the last one. */
function enterStory(context: Pick<StoryContext, 'id' | 'parameters'>): void {
  const changed = current.id !== context.id;
  current = { id: context.id, parameters: context.parameters };
  if (changed)
    spies.forEach((spy) => {
      spy.mockClear();
    });
  listeners.forEach((listener) => {
    listener();
  });
}

/** Runs `listener` whenever a story is (re-)rendered, e.g. to reset mocked state. */
export function onEnterStory(listener: () => void): void {
  listeners.add(listener);
}

/** `parameters[key]` of the current story, or `{}`. */
export function frameworkParameters(key: string): Record<string, unknown> {
  const value: unknown = current.parameters[key];
  return isRecord(value) ? value : {};
}

/** Shows a call in the Actions panel (only inside the manager's iframe). */
export function reportAction(name: string, args: unknown[]): void {
  // Outside the manager (standalone iframe.html, unit tests) there is no one to tell
  if (typeof document === 'undefined' || globalThis.parent === globalThis.window) return;
  send(globalThis.parent, {
    type: 'action',
    id: current.id,
    name,
    ...actionLog(args),
    time: Date.now(),
  });
}

/**
 * A spy named `name`: its calls go to the Actions panel and are cleared when the story changes.
 * Without `impl` it returns `undefined` (`action<[href: string]>('router.push')`).
 */
export function action<A extends unknown[], R>(
  name: string,
  impl: (...args: A) => R,
): Mock<(...args: A) => R>;
// oxlint-disable-next-line typescript/no-unnecessary-type-parameters -- 呼ぶ側が型引数で引数と戻り値を書く（`action<[href: string]>('router.push')`）
export function action<A extends unknown[], R = undefined>(
  name: string,
): Mock<(...args: A) => R | undefined>;
export function action<A extends unknown[], R>(
  name: string,
  impl?: (...args: A) => R,
): Mock<(...args: A) => R | undefined> {
  const spy = fn((...args: A): R | undefined => impl?.(...args));
  spy.mockName(name);
  spies.add(spy);
  return spy;
}

/** Shows the calls of `spy` in the Actions panel too, like those of `action()` spies. */
export function reported<M extends MockInstance>(spy: M): M {
  spies.add(spy);
  return spy;
}

// Reported on every call, also when a story gave the spy another implementation (`mockImplementation`)
onMockCall((mock, args) => {
  if (spies.has(mock)) reportAction(mock.getMockName(), args);
});

/** A renderer that tells the mocks about the story before delegating to `base`. */
export function withFramework(base: RendererModule): RendererModule {
  return {
    ...base,
    render: async (storyFn, el, context) => {
      enterStory(context);
      await base.render(storyFn, el, context);
    },
  };
}

/** Reads a string from the framework parameters (`undefined` when it is not a string). */
export function stringParam(params: Record<string, unknown>, key: string): string | undefined {
  const value = params[key];
  return typeof value === 'string' ? value : undefined;
}

/** Reads an object from the framework parameters (`{}` when it is not one). */
export function recordParam(params: Record<string, unknown>, key: string): Record<string, unknown> {
  const value = params[key];
  return isRecord(value) ? value : {};
}
