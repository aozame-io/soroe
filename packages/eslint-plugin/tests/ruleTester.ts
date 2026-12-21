/**
 * ESLint's RuleTester on bun test, parsing TypeScript like a real project
 * (`satisfies`, type annotations, `!`).
 */
import { describe, it } from 'bun:test';

import parser from '@typescript-eslint/parser';
import { type Rule, RuleTester } from 'eslint';

import type { Rule as OwnRule } from '../src/types';

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const tester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 'latest', sourceType: 'module' },
});

type Tests = Parameters<RuleTester['run']>[2];

export function run(name: string, rule: OwnRule, tests: Tests): void {
  // Our rules are typed with TS-ESTree nodes; ESLint's types use ESTree. Same objects at runtime.
  tester.run(name, rule as unknown as Rule.RuleModule, tests);
}
