/**
 * `fn()` of `soroe`: the same Vitest spy as `fn()` of `@soroe/soroe/test` (src/story/testing/spy.ts), so
 * `expect(spy).toHaveBeenCalled()` works on it and it is reset between stories, as in Storybook.
 */
import { isMockFunction, type Mock } from './spy';

export { fn, type Mock } from './spy';
export type { MockResult } from '#vendor/spy.js';

export function isMock(v: unknown): v is Mock {
  return isMockFunction(v);
}

/**
 * Types a function imported from a mocked module as the spy it is at runtime:
 * `mocked(getUser).mockResolvedValue(user)`. Throws when the function is not a spy,
 * which usually means the module is not listed in `mocks`.
 */
export function mocked<A extends unknown[], R>(f: (...args: A) => R): Mock<(...args: A) => R> {
  if (!isMockOf(f)) {
    throw new TypeError(
      `${f.name || 'function'} is not a mock. Is its module listed in "mocks" (soroe.config) or in sb.mock()?`,
    );
  }
  return f;
}

function isMockOf<A extends unknown[], R>(f: (...args: A) => R): f is Mock<(...args: A) => R> {
  return isMockFunction(f);
}
