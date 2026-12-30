/**
 * The spies of `@soroe/soroe/test`, as in Storybook's `storybook/test`
 * (core/src/test/spy.ts): Vitest's mocks, kept in a registry of our own.
 *
 * @vitest/spy stopped tracking `fn()` mocks for `restoreAllMocks()` in Vitest 4, so the helpers
 * below go through every mock made by `fn()` / `spyOn()` (and the framework / module mocks, which
 * use `fn()` too) and reset it between stories. Loaded without the rest of `@soroe/soroe/test`
 * (vendor/spy.js shares its copy of @vitest/spy with vendor/testing.js).
 */
import {
  type Constructable,
  isMockFunction,
  type MaybeMocked,
  type Mock as VitestMock,
  type MockInstance,
  type Procedure,
  fn as vitestFn,
  spyOn as vitestSpyOn,
} from '#vendor/spy.js';

export { isMockFunction, type MockInstance } from '#vendor/spy.js';

/**
 * The mock of a function, as `fn()` returns it (the shape Storybook's `storybook/test` keeps:
 * Vitest's `Mock<T>` is a conditional type that TypeScript cannot infer `T` through).
 */
export type Mock<T extends Procedure = Procedure> = {
  new (...args: Parameters<T>): ReturnType<T>;
  (...args: Parameters<T>): ReturnType<T>;
} & MockInstance<T>;

const REGISTRY = Symbol.for('soroe/mocks');

/** Shared through globalThis: a second copy of this module (another URL) uses the same mocks. */
function mocks(): Set<MockInstance> {
  const existing: unknown = Reflect.get(globalThis, REGISTRY);
  if (existing instanceof Set) {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- この Set に入れるのは下の fn / spyOn だけ
    return existing as Set<MockInstance>;
  }
  const created = new Set<MockInstance>();
  Reflect.set(globalThis, REGISTRY, created);
  return created;
}

/** What a spy without a type argument is typed as (an arg like `onClick: fn()`): fits any callback. */
type AnyCallback = (...args: unknown[]) => void;

type Listener = (mock: MockInstance, args: unknown[]) => void;
const listeners = new Set<Listener>();
const watched = new WeakSet<MockInstance>();

/**
 * Calls `listener` on every call of every spy (before its implementation runs), as `onMockCall` of
 * Storybook: the framework mocks report their calls to the Actions panel this way, whatever
 * implementation a story gives them. Returns a function that stops it.
 */
export function onMockCall(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * @vitest/spy records a call by pushing to `mock.mock.calls` (with `Array.prototype.push`, so not
 * through the array's own `push`) and replaces the array on `mockClear()`. Every calls array is
 * wrapped in a Proxy that sees a new index being set; the mock itself stays the same function.
 */
function watch<M extends MockInstance>(mock: M): M {
  if (watched.has(mock)) return mock;
  watched.add(mock);
  const state = mock.mock;
  const wrap = (calls: unknown[][]): unknown[][] =>
    new Proxy(calls, {
      set(target, key, value: unknown, receiver): boolean {
        const added = typeof key === 'string' && /^\d+$/u.test(key) && Number(key) >= target.length;
        const ok = Reflect.set(target, key, value, receiver);
        if (added && Array.isArray(value)) notify(mock, value);
        return ok;
      },
    });
  let calls = wrap(state.calls);
  Object.defineProperty(state, 'calls', {
    configurable: true,
    enumerable: true,
    get: () => calls,
    set: (next: unknown[][]) => {
      calls = wrap(next);
    },
  });
  return mock;
}

function notify(mock: MockInstance, args: unknown[]): void {
  listeners.forEach((listener) => {
    // A failing listener must not break the call of the component that called the spy
    try {
      listener(mock, args);
    } catch (error) {
      console.error(error);
    }
  });
}

/** Creates a spy, as `fn()` of `storybook/test`. Without an implementation it returns `undefined`. */
export function fn<T extends Procedure = AnyCallback>(implementation?: T): Mock<T>;
export function fn<T extends Constructable>(implementation: T): VitestMock<T>;
// oxlint-disable-next-line typescript/unified-signatures -- 最初の形を最後にもう一度（`ReturnType<typeof fn>` が関数の Mock になるように。Storybook と同じ）
export function fn<T extends Procedure = AnyCallback>(implementation?: T): Mock<T>;
export function fn(implementation?: Procedure | Constructable): unknown {
  const mock = implementation === undefined ? vitestFn() : vitestFn(implementation);
  // Named after a named implementation, e.g. in the Actions panel (as in Storybook).
  if (
    implementation !== undefined &&
    implementation.name !== '' &&
    !isMockFunction(implementation)
  ) {
    mock.mockName(implementation.name);
  }
  mocks().add(mock);
  return watch(mock);
}

/** `spyOn(object, 'method')`, registered so that it is restored after the story. */
function registeredSpyOn(...args: unknown[]): MockInstance {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- spyOn の多重定義をそのまま通すだけ（Storybook の spy.ts と同じ）
  const mock = Reflect.apply(vitestSpyOn, undefined, args) as MockInstance;
  mocks().add(mock);
  return watch(mock);
}
// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 型は Vitest の spyOn のまま（中身は登録を足しただけ）
export const spyOn = registeredSpyOn as typeof vitestSpyOn;

/** Type helper, as in `storybook/test` (`mocked(fn).mockReturnValue(...)`). */
export function mocked<T>(item: T): MaybeMocked<T> {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- storybook/test と同じく型だけの道具
  return item as MaybeMocked<T>;
}

/** Since Vitest 4 `mockReset()` forgets the name; the spies of args are named after their arg. */
function keepingName(mock: MockInstance, reset: () => void): void {
  const name = mock.getMockName();
  reset();
  mock.mockName(name);
}

/** `mockClear()` on every spy: forgets the calls, keeps the implementation. */
export function clearAllMocks(): void {
  mocks().forEach((mock) => {
    mock.mockClear();
  });
}

/** `mockReset()` on every spy: forgets the calls and every implementation set since. */
export function resetAllMocks(): void {
  mocks().forEach((mock) => {
    keepingName(mock, () => {
      mock.mockReset();
    });
  });
}

/** `mockRestore()` on every spy: also puts back what `spyOn` replaced. Storybook's default per story. */
export function restoreAllMocks(): void {
  mocks().forEach((mock) => {
    keepingName(mock, () => {
      mock.mockRestore();
    });
  });
}
