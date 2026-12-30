/**
 * TypeScript for ESLint without the `typescript` package: oxc's parser gives the tree of
 * typescript-eslint (TS-ESTree), and this adds what ESLint asks for besides it. The rules run on the
 * real `@typescript-eslint/parser` in a new project in tests/checks/installAll.ts of the repository.
 */
import { analyze } from '@typescript-eslint/scope-manager';
import type { TSESTree } from '@typescript-eslint/types';
import { visitorKeys } from '@typescript-eslint/visitor-keys';
import type { Linter } from 'eslint';
import { parseSync } from 'oxc-parser';

type Position = { line: number; column: number };
type Placed = { type: string; start: number; end: number };
type Part = Placed & { range: [number, number]; loc: { start: Position; end: Position } };

const isNode = (value: unknown): value is Part =>
  typeof value === 'object' && value !== null && 'type' in value && 'start' in value;

const childrenOf = (node: Part): Part[] => (Object.values(node) as unknown[]).flat().filter(isNode);

/** Every node, a parent before its children. */
const nodesOf = (node: Part): Part[] => [node, ...childrenOf(node).flatMap(nodesOf)];

/** Turns places in the text (0, 1, 2, …) into lines and columns, and writes both on `one`. */
function placer(code: string): <One extends Placed>(one: One) => One & Part {
  const starts = [0, ...Array.from(code.matchAll(/\n/gu), ({ index }) => index + 1)];
  const at = (place: number): Position => {
    const line = starts.findLastIndex((start) => start <= place);
    return { line: line + 1, column: place - (starts[line] ?? 0) };
  };
  return (one) =>
    Object.assign(one, {
      range: [one.start, one.end] as [number, number],
      loc: { start: at(one.start), end: at(one.end) },
    });
}

/**
 * The words and signs of the code. The nodes with nothing below them (names, strings, numbers) are one
 * each, and what stands between them and is no comment is cut at the signs.
 */
function tokensOf(code: string, nodes: readonly Part[], comments: readonly Part[]): Placed[] {
  const whole = [
    ...nodes.filter((node) => node.start < node.end && childrenOf(node).length === 0),
    ...comments,
  ].toSorted((a, b) => a.start - b.start);
  const between = [{ end: 0 }, ...whole].flatMap(({ end }, i) => {
    const text = code.slice(end, whole[i]?.start ?? code.length);
    return Array.from(text.matchAll(/[\w$]+|=>|\.{3}|[^\s\w$]/gu), ({ 0: { length }, index }) => ({
      type: 'Punctuator',
      start: end + index,
      end: end + index + length,
    }));
  });
  const leaves = whole
    .filter((part) => !comments.includes(part))
    .map(({ type, start, end }) => ({ type, start, end }));
  return [...leaves, ...between].toSorted((a, b) => a.start - b.start);
}

export const parser: Linter.Parser = {
  meta: { name: 'soroe-tests-parser' },
  parseForESLint(code, options?: { filePath?: string }) {
    const path = options?.filePath ?? '';
    const { program, comments, errors } = parseSync(/\.tsx?$/u.test(path) ? path : 'a.ts', code, {
      preserveParens: false,
    });
    if (errors[0] !== undefined) throw new SyntaxError(errors[0].message);
    const place = placer(code);
    const nodes = nodesOf(program as unknown as Part);
    nodes.forEach((node) => {
      place(node);
    });
    const remarks = comments.map(place);
    const tokens = tokensOf(code, nodes, remarks).map((token) =>
      Object.assign(place(token), { value: code.slice(token.start, token.end) }),
    );
    const ast = Object.assign(program, { comments: remarks, tokens });
    return {
      ast,
      scopeManager: analyze(ast as unknown as TSESTree.Program, {
        sourceType: 'module',
      }),
      visitorKeys: visitorKeys as NonNullable<Linter.ESLintParseResult['visitorKeys']>,
    };
  },
};
