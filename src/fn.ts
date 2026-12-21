/** Minimal spy function. Calls show up in the Actions panel and can be asserted in tests. */
export type Mock<A extends any[] = any[], R = any> = {
  (...args: A): R;
  mock: { calls: A[]; results: { type: 'return' | 'throw'; value: unknown }[] };
  _isMockFunction: true;
  getMockName(): string;
  mockName(name: string): Mock<A, R>;
  mockClear(): Mock<A, R>;
  mockImplementation(impl: (...args: A) => R): Mock<A, R>;
}

export function fn<A extends any[] = any[], R = any>(impl?: (...args: A) => R): Mock<A, R> {
  let current = impl;
  let name = 'fn()';
  const mock: Mock<A, R>['mock'] = { calls: [], results: [] };
  const spy = function (this: unknown, ...args: A): R {
    mock.calls.push(args);
    try {
      const value = current ? current.apply(this, args) : (undefined as R);
      mock.results.push({ type: 'return', value });
      return value;
    } catch (error) {
      mock.results.push({ type: 'throw', value: error });
      throw error;
    }
  } as Mock<A, R>;
  spy.mock = mock;
  spy._isMockFunction = true;
  spy.getMockName = () => name;
  spy.mockName = (n) => ((name = n), spy);
  spy.mockClear = () => ((mock.calls.length = 0), (mock.results.length = 0), spy);
  spy.mockImplementation = (i) => ((current = i), spy);
  return spy;
}

export function isMock(v: unknown): v is Mock {
  return typeof v === 'function' &&  (v as Mock)._isMockFunction;
}
