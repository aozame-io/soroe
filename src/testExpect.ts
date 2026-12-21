/** `expect` of `web-catalog/test`: Vitest's expect + jest-dom matchers, built like Storybook's. */
// oxlint-disable-next-line import/no-namespace -- jest-dom の matcher をまとめて expect.extend に渡す（名前の一覧を持たない）
import * as jestDomMatchers from '@testing-library/jest-dom/matchers';
import {
  customMatchers,
  getState,
  JestAsymmetricMatchers,
  JestChaiExpect,
  JestExtend,
  setState,
  type Assertion,
  type ExpectStatic,
} from '@vitest/expect';
import { expect as chaiExpect, use as chaiUse } from 'chai';

import { callLabel, describeValue, instantInteraction } from './instrument';

function createExpect(): ExpectStatic {
  const plugin = chaiUse;
  plugin(JestExtend);
  plugin(JestChaiExpect);
  plugin(JestAsymmetricMatchers);
  // Same construction as Vitest's (and Storybook's) `createExpect`.
  const call = (value: unknown, message?: string): Chai.Assertion => {
    const { assertionCalls } = getState(e);
    setState({ assertionCalls: assertionCalls + 1, soft: false }, e);
    return chaiExpect(value, message);
  };
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 下の Object.assign で ExpectStatic の残りを足す
  const e = call as ExpectStatic;
  Object.assign(e, chaiExpect);
  e.getState = () => getState(e);
  e.setState = (state) => {
    setState(state, e);
  };
  // chai.expect.extend(expect, matchers) is added by the JestExtend plugin above.
  const chaiExtend: unknown = Reflect.get(chaiExpect, 'extend');
  e.extend = (matchers) => {
    if (typeof chaiExtend === 'function') Reflect.apply(chaiExtend, chaiExpect, [e, matchers]);
  };
  setState(
    {
      assertionCalls: 0,
      isExpectingAssertions: false,
      isExpectingAssertionsError: null,
      expectedAssertionsNumber: null,
      expectedAssertionsNumberErrorGen: null,
    },
    e,
  );
  e.extend(customMatchers);
  e.extend(jestDomMatchers);
  return e;
}

const baseExpect = createExpect();
const CHAINS = new Set(['not', 'resolves', 'rejects']);

/** Lists `expect(x).toBe(y)` (and `.not.` / `.resolves.` chains) as one interaction. */
function instrumentAssertion<T extends object>(assertion: T, label: string): T {
  return new Proxy(assertion, {
    get(target, prop, receiver) {
      const value: unknown = Reflect.get(target, prop, receiver);
      if (typeof prop !== 'string') return value;
      if (CHAINS.has(prop) && typeof value === 'object' && value !== null)
        return instrumentAssertion(value, `${label}.${prop}`);
      if (typeof value !== 'function' || !prop.startsWith('to')) return value;
      return (...args: unknown[]): unknown =>
        instantInteraction(callLabel(`${label}.${prop}`, args), (): unknown =>
          Reflect.apply(value, target, args),
        );
    },
  });
}

/** Same object; only the matchers' return type changes (see {@link Expect}). */
function promised<T>(assertion: Assertion<void, T>): Assertion<Promise<void>, T> {
  const loose: unknown = assertion;
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 実行時は同期で、デバッガが止めるときだけ Promise を返す。Storybook と同じく Promise として型を付ける
  return loose as Assertion<Promise<void>, T>;
}

/**
 * As in storybook/test, matchers are typed as returning promises: they run synchronously, but
 * return a promise while the Interactions debugger is paused before them. `await` them.
 */
export type Expect = (<T>(actual: T, message?: string) => Assertion<Promise<void>, T>) &
  ExpectStatic;

export const expect: Expect = Object.assign(
  <T>(value: T, message?: string): Assertion<Promise<void>, T> =>
    promised(instrumentAssertion(baseExpect(value, message), `expect(${describeValue(value)})`)),
  baseExpect,
);

declare module '@vitest/expect' {
  // jest-dom matchers (toBeInTheDocument, toHaveTextContent...), as in storybook/test.
  // oxlint-disable-next-line typescript/consistent-type-definitions -- 既存の interface に足すには interface が要る
  interface Assertion<
    R extends void | Promise<void> = void,
    T = unknown,
  > extends jestDomMatchers.TestingLibraryMatchers<T, R> {}
}
