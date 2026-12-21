/** Minimal spy function. Calls show up in the Actions panel and can be asserted in tests. */
export type MockResult = { type: 'return' | 'throw'; value: unknown };

export type Mock<A extends unknown[] = unknown[], R = unknown> = ((...args: A) => R) & {
  mock: { calls: A[]; results: MockResult[]; lastCall: A | undefined };
  isMockFunction: true;
  getMockName: () => string;
  mockName: (name: string) => Mock<A, R>;
  /** Forget recorded calls, keep the implementation. */
  mockClear: () => Mock<A, R>;
  /** Forget calls and every implementation set since creation (back to the original one). */
  mockReset: () => Mock<A, R>;
  /** Same as `mockReset` here: a spy never replaces the function it wraps. */
  mockRestore: () => Mock<A, R>;
  mockImplementation: (impl: (...args: A) => R) => Mock<A, R>;
  mockImplementationOnce: (impl: (...args: A) => R) => Mock<A, R>;
  mockReturnValue: (value: R) => Mock<A, R>;
  mockReturnValueOnce: (value: R) => Mock<A, R>;
  mockResolvedValue: (value: Awaited<R>) => Mock<A, R>;
  mockResolvedValueOnce: (value: Awaited<R>) => Mock<A, R>;
  mockRejectedValue: (reason: unknown) => Mock<A, R>;
  mockRejectedValueOnce: (reason: unknown) => Mock<A, R>;
};

/** Creates a spy. Without an implementation it returns `undefined`. */
export function fn<A extends unknown[] = unknown[], R = unknown>(
  impl?: (...args: A) => R,
): Mock<A, R | undefined> {
  type Impl = (...args: A) => R | undefined;
  const original: Impl | undefined = impl;
  let current: Impl | undefined = impl;
  let once: Impl[] = [];
  let name = 'fn()';
  const mock: Mock<A, R | undefined>['mock'] = { calls: [], results: [], lastCall: undefined };
  const call = (...args: A): R | undefined => {
    mock.calls.push(args);
    mock.lastCall = args;
    const next = once.shift() ?? current;
    try {
      const value = next?.(...args);
      mock.results.push({ type: 'return', value });
      return value;
    } catch (error) {
      mock.results.push({ type: 'throw', value: error });
      throw error;
    }
  };
  const set = (next: Impl): Mock<A, R | undefined> => {
    current = next;
    return spy;
  };
  const setOnce = (next: Impl): Mock<A, R | undefined> => {
    once.push(next);
    return spy;
  };
  // `mockResolvedValue` & co. return promises; the spy is typed by the function it stands in for.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- mockResolvedValue などは Promise を返す関数の代役にだけ使う（Vitest の vi.fn と同じ約束）。R が Promise かは型で縛れない
  const asResult = (p: Promise<unknown>): R | undefined => p as R;
  const resolved =
    (value: unknown): Impl =>
    () =>
      asResult(Promise.resolve(value));
  const rejected =
    (reason: unknown): Impl =>
    () =>
      asResult(Promise.reject(toError(reason)));
  const reset = (): Mock<A, R | undefined> => {
    mock.calls.length = 0;
    mock.results.length = 0;
    mock.lastCall = undefined;
    current = original;
    once = [];
    return spy;
  };
  const spy: Mock<A, R | undefined> = Object.assign(call, {
    mock,
    isMockFunction: true as const,
    getMockName: () => name,
    mockName: (next: string) => {
      name = next;
      return spy;
    },
    mockClear: () => {
      mock.calls.length = 0;
      mock.results.length = 0;
      mock.lastCall = undefined;
      return spy;
    },
    mockReset: reset,
    mockRestore: reset,
    mockImplementation: set,
    mockImplementationOnce: setOnce,
    mockReturnValue: (value: R | undefined) => set(() => value),
    mockReturnValueOnce: (value: R | undefined) => setOnce(() => value),
    mockResolvedValue: (value: unknown) => set(resolved(value)),
    mockResolvedValueOnce: (value: unknown) => setOnce(resolved(value)),
    mockRejectedValue: (reason: unknown) => set(rejected(reason)),
    mockRejectedValueOnce: (reason: unknown) => setOnce(rejected(reason)),
  });
  return spy;
}

function toError(reason: unknown): Error {
  return reason instanceof Error ? reason : new Error(String(reason));
}

export function isMock(v: unknown): v is Mock {
  return typeof v === 'function' && 'isMockFunction' in v && v.isMockFunction === true;
}

/**
 * Types a function imported from a mocked module as the spy it is at runtime:
 * `mocked(getUser).mockResolvedValue(user)`. Throws when the function is not a spy,
 * which usually means the module is not listed in `mocks`.
 */
export function mocked<A extends unknown[], R>(f: (...args: A) => R): Mock<A, R> {
  if (!isMockOf(f)) {
    throw new TypeError(
      `${f.name || 'function'} is not a mock. Is its module listed in "mocks" (web-catalog.config) or in sb.mock()?`,
    );
  }
  return f;
}

function isMockOf<A extends unknown[], R>(f: (...args: A) => R): f is Mock<A, R> {
  return isMock(f);
}
