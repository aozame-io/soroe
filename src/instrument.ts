import type { BoundFunctions, queries } from '@testing-library/dom';
import type { UserEvent } from '@testing-library/user-event';

/**
 * The hook that lets the Interactions panel list (and the debugger pause) what a `play` function
 * does. `web-catalog/test` (expect, userEvent, Testing Library) and the small helpers in
 * `web-catalog` call it; the preview installs it while a play function runs.
 */
export type Instrument = {
  /** An async interaction: listed, and the debugger can pause before it. */
  run: <T>(label: string, fn: () => Promise<T>) => Promise<T>;
  /**
   * A synchronous one (an `expect` matcher, `fireEvent`): runs at once, except when the debugger
   * pauses before it. Then it returns a promise, as Storybook's instrumenter does — which is why
   * these are typed as returning promises and should be awaited.
   */
  instant: <T>(label: string, fn: () => T) => T | Promise<T>;
};

// On globalThis so that every copy of these modules (stories vs. the preview runtime) shares it.
const INSTRUMENT = Symbol.for('web-catalog/instrument');
type Holder = { [INSTRUMENT]?: Instrument | undefined };

function holder(): Holder & typeof globalThis {
  return globalThis;
}

/** Installs `hook` and returns the previous one. */
export function setInstrument(hook: Instrument | undefined): Instrument | undefined {
  const h = holder();
  const previous = h[INSTRUMENT];
  h[INSTRUMENT] = hook;
  return previous;
}

export function interaction<T>(label: string, fn: () => Promise<T>): Promise<T> {
  const hook = holder()[INSTRUMENT];
  return hook === undefined ? fn() : hook.run(label, fn);
}

export function instantInteraction<T>(label: string, fn: () => T): T | Promise<T> {
  const hook = holder()[INSTRUMENT];
  return hook === undefined ? fn() : hook.instant(label, fn);
}

/** `name(arg1, arg2)` with each argument shortened by {@link describeValue}. */
export function callLabel(name: string, args: readonly unknown[]): string {
  return `${name}(${args.map((a) => describeValue(a)).join(', ')})`;
}

const MAX = 40;

/** `<input#email.field>`, `"text"`, `5`, `{…}`: how a value is shown in the Interactions panel. */
export function describeValue(value: unknown): string {
  if (typeof Element !== 'undefined' && value instanceof Element) {
    const id = value.id === '' ? '' : `#${value.id}`;
    const cls = [...value.classList].map((c) => `.${c}`).join('');
    return `<${value.tagName.toLowerCase()}${id}${cls}>`;
  }
  if (typeof value === 'string')
    return JSON.stringify(value.length > MAX ? `${value.slice(0, MAX)}…` : value);
  if (typeof value === 'function') {
    // Spies show their name (args spies are named after the arg, as in Storybook).
    const getName: unknown = Reflect.get(value, 'getMockName');
    const mockName: unknown =
      typeof getName === 'function' ? Reflect.apply(getName, value, []) : undefined;
    if (typeof mockName === 'string') return mockName;
    return value.name === '' ? 'fn' : value.name;
  }
  if (Array.isArray(value)) return '[…]';
  if (value instanceof RegExp) return String(value);
  if (value !== null && typeof value === 'object') return '{…}';
  return String(value);
}

/** What `web-catalog/test` gives the preview once loaded (mock resets, `canvas` / `userEvent`). */
export type TestApi = {
  /** Resets spies per `parameters.test` and names the spies in `args` after their arg. */
  resetMocks: (parameters: Record<string, unknown>, args: Record<string, unknown>) => void;
  playContext: (canvasElement: HTMLElement) => {
    canvas: BoundFunctions<typeof queries>;
    userEvent: UserEvent;
  };
};

const TEST_API = Symbol.for('web-catalog/test');
type TestHolder = { [TEST_API]?: TestApi | undefined };

export function registerTestApi(api: TestApi): void {
  const h: TestHolder & typeof globalThis = globalThis;
  h[TEST_API] = api;
}

/** Loads `web-catalog/test` (a separate chunk: only stories with a play function pay for it). */
export async function ensureTestApi(): Promise<TestApi> {
  await import('./test');
  const api = loadedTestApi();
  if (api === undefined) throw new Error('web-catalog/test did not register itself');
  return api;
}

/** The loaded `web-catalog/test`, if a story (or a play function) has imported it. */
export function loadedTestApi(): TestApi | undefined {
  const h: TestHolder & typeof globalThis = globalThis;
  return h[TEST_API];
}

type PlayExtras = ReturnType<TestApi['playContext']>;

/**
 * `canvas` and `userEvent` for a play function. Empty where there is no DOM (portable stories in
 * a plain `bun test`): Testing Library needs `document`.
 */
export async function playExtras(canvasElement: HTMLElement): Promise<PlayExtras> {
  if (typeof document === 'undefined') return noExtras();
  const api = loadedTestApi() ?? (await ensureTestApi());
  return api.playContext(canvasElement);
}

function noExtras(): PlayExtras {
  const empty: object = {};
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- DOM が無いところでは canvas / userEvent は作れない（Storybook も同じ）
  return empty as PlayExtras;
}
