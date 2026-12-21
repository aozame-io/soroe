/**
 * Entry of vendor/testing.js: everything `@soroe/soroe/test` uses from Testing Library, user-event,
 * jest-dom, Vitest's expect / spy and chai, bundled into one file by scripts/vendor.ts, the way
 * Storybook ships `storybook/test` inside its core package (no install-time dependencies).
 *
 * The libraries are CommonJS or ship CommonJS-style types, so the linter cannot see their names:
 * import/export and the type-only rules are off here.
 */
/* oxlint-disable import/export, import/no-namespace, unicorn/prefer-export-from */
// jest-dom の matcher をまとめて expect.extend に渡す（名前の一覧を持たない）。
// `export * as` にすると bun build が CommonJS の jest-dom を落とすので、import してから出す
import * as jestDomMatchers from '@testing-library/jest-dom/matchers';

export * from '@testing-library/dom';
export { userEvent } from '@testing-library/user-event';
export {
  customMatchers,
  getState,
  JestAsymmetricMatchers,
  JestChaiExpect,
  JestExtend,
  setState,
} from '@vitest/expect';
export * from '@vitest/spy';
export { expect as chaiExpect, use as chaiUse } from 'chai';
export { jestDomMatchers };
