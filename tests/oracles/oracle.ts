/**
 * An oracle checks a promise ("for every …") on many generated inputs, against an expected answer
 * that is worked out without the code under test. fast-check makes the inputs and shrinks a failing
 * one to the smallest that still fails. CLAUDE.md says when to write one.
 *
 * The inputs are the same on every run, so CI never fails by chance. A failure prints the seed, the
 * path and the shrunken input. To look further than CI does, or to replay a failure:
 *
 *   ORACLE_RUNS=5000 ORACLE_SEED=7 bun test tests/oracles
 *   ORACLE_SEED=1 ORACLE_PATH=3:0:2 bun test tests/oracles -t '<law>'
 */
import { test } from 'bun:test';

import { assert, property, type Arbitrary } from 'fast-check';

export type Law<T> = {
  /** "For every …": the promise, which is also the name of the test. */
  law: string;
  /** Where the promise is written: the docs, Storybook's behavior, or a decision. */
  authority: string;
  inputs: Arbitrary<T>;
  /** Inputs at the edges of the law. They run every time, before the generated ones. */
  edges: readonly T[];
  /** Runs the code on one input and `expect`s what the law promises. */
  check: (input: T) => Promise<void>;
};

const RUNS = 100;

export function oracle<T>({ law, authority, inputs, edges, check }: Law<T>): void {
  test(law, async () => {
    const { ORACLE_RUNS: runs, ORACLE_SEED: seed, ORACLE_PATH: path } = process.env;
    // Without the second argument that fast-check gives, which is not a part of the law
    const promise = property(inputs, (input) => check(input));
    try {
      await assert(promise, {
        numRuns: Number(runs ?? RUNS),
        seed: Number(seed ?? 1),
        ...(path === undefined ? {} : { path }),
        examples: edges.map((edge): [T] => [edge]),
      });
    } catch (error) {
      const report = error instanceof Error ? error.message : law;
      throw new Error(`${report}\n\nAuthority: ${authority}`, { cause: error });
    }
  });
}
