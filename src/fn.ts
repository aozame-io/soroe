/** Minimal spy function. Calls show up in the Actions panel and can be asserted in tests. */
export type MockResult = { type: 'return' | 'throw'; value: unknown };

export type Mock<A extends unknown[] = unknown[], R = unknown> = ((...args: A) => R) & {
  mock: { calls: A[]; results: MockResult[] };
  isMockFunction: true;
  getMockName: () => string;
  mockName: (name: string) => Mock<A, R>;
  mockClear: () => Mock<A, R>;
  mockImplementation: (impl: (...args: A) => R) => Mock<A, R>;
};

/** Creates a spy. Without an implementation it returns `undefined`. */
export function fn<A extends unknown[] = unknown[], R = unknown>(
  impl?: (...args: A) => R,
): Mock<A, R | undefined> {
  let current: ((...args: A) => R | undefined) | undefined = impl;
  let name = 'fn()';
  const mock: { calls: A[]; results: MockResult[] } = { calls: [], results: [] };
  const call = (...args: A): R | undefined => {
    mock.calls.push(args);
    try {
      const value = current?.(...args);
      mock.results.push({ type: 'return', value });
      return value;
    } catch (error) {
      mock.results.push({ type: 'throw', value: error });
      throw error;
    }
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
      return spy;
    },
    mockImplementation: (next: (...args: A) => R | undefined) => {
      current = next;
      return spy;
    },
  });
  return spy;
}

export function isMock(v: unknown): v is Mock {
  return typeof v === 'function' && 'isMockFunction' in v && v.isMockFunction === true;
}
