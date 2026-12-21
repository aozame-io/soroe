/**
 * Entry of vendor/testing.d.ts: the types of vendor/testing.js (scripts/vendor/testing.ts), with
 * every type of the bundled libraries inlined (dts-bundle-generator), so users type-check
 * `@soroe/soroe/test` without installing them.
 */
// oxlint-disable import/export -- CommonJS の型定義から名前を数えられないだけで、実際は名前つきで出している
import type { MatchersObject } from '@vitest/expect';

// oxlint-disable-next-line import/no-namespace -- jest-dom の型は namespace の中にしか無い
import type * as matchers from '../../node_modules/@testing-library/jest-dom/types/matchers';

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
