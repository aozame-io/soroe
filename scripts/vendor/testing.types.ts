/**
 * Entry of vendor/testing.d.ts: the types of vendor/testing.js (scripts/vendor/testing.ts), with
 * every type of the bundled libraries inlined (scripts/vendor/bundleTypes.ts), so users type-check
 * `@soroe/soroe/test` without installing them.
 */
import type { MatchersObject } from '@vitest/expect';

import type matchers from '../../node_modules/@testing-library/jest-dom/types/matchers';

export * from '@testing-library/dom';
export { userEvent, type UserEvent } from '@testing-library/user-event';
export {
  customMatchers,
  getState,
  JestAsymmetricMatchers,
  JestChaiExpect,
  JestExtend,
  setState,
  type Assertion,
  type ExpectStatic,
  type MatchersObject,
} from '@vitest/expect';
export * from '@vitest/spy';
export { expect as chaiExpect, use as chaiUse } from 'chai';

/** jest-dom's matchers (`toBeInTheDocument`...), as `Assertion` gets them in testExpect.ts. */
export type TestingLibraryMatchers<E, R> = matchers.TestingLibraryMatchers<E, R>;
/** jest-dom's matcher functions, for `expect.extend`. */
export declare const jestDomMatchers: MatchersObject;
