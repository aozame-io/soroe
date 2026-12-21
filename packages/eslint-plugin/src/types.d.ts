/**
 * The slice of the ESLint rule API the rules use, typed with TS-ESTree nodes. ESLint, oxlint's JS
 * plugins and `bun lint` all hand rules this shape (checked by tests/runtimes.test.ts).
 */
import type { TSESTree } from '@typescript-eslint/types';

export type Node = TSESTree.Node;
export type Range = readonly [number, number];
export type Ranged = { range: Range };
export type Fix = { range: Range; text: string };

export type Fixer = {
  insertTextBefore: (node: Ranged, text: string) => Fix;
  insertTextAfter: (node: Ranged, text: string) => Fix;
  replaceText: (node: Ranged, text: string) => Fix;
  replaceTextRange: (range: Range, text: string) => Fix;
  remove: (node: Ranged) => Fix;
  removeRange: (range: Range) => Fix;
};
export type FixFn = (fixer: Fixer) => Fix | Iterable<Fix> | null;

export type Token = { type: string; value: string; range: Range };

export type Reference = {
  identifier: TSESTree.Identifier | TSESTree.JSXIdentifier;
  init?: boolean | null;
  isWrite: () => boolean;
};
export type Definition = { type: string; node: Node; parent?: Node | null };
export type Variable = { name: string; defs: Definition[]; references: Reference[] };
export type Scope = { type: string; set: Map<string, Variable>; upper: Scope | null };

export type SourceCode = {
  text: string;
  ast: TSESTree.Program;
  getScope: (node: Node) => Scope;
  getText: (node?: Ranged) => string;
  getTokenAfter: (node: Ranged) => Token | null;
  getTokenBefore: (node: Ranged) => Token | null;
  scopeManager: { scopes: Scope[] } | null;
};

export type Data = Record<string, string>;
export type Suggestion = { messageId: string; data?: Data; fix: FixFn };
export type Descriptor = {
  node: Node;
  messageId: string;
  data?: Data;
  fix?: FixFn;
  suggest?: Suggestion[];
};

export type Context = {
  sourceCode: SourceCode;
  filename: string;
  /** ESLint and oxlint set it; older runtimes may not. */
  cwd?: string;
  options: readonly unknown[];
  report: (descriptor: Descriptor) => void;
};

export type Listener = {
  AssignmentExpression?: (node: TSESTree.AssignmentExpression) => void;
  CallExpression?: (node: TSESTree.CallExpression) => void;
  ExportDefaultDeclaration?: (node: TSESTree.ExportDefaultDeclaration) => void;
  ExportNamedDeclaration?: (node: TSESTree.ExportNamedDeclaration) => void;
  ExpressionStatement?: (node: TSESTree.ExpressionStatement) => void;
  ImportDeclaration?: (node: TSESTree.ImportDeclaration) => void;
  ImportSpecifier?: (node: TSESTree.ImportSpecifier) => void;
  VariableDeclarator?: (node: TSESTree.VariableDeclarator) => void;
  'Program:exit'?: (node: TSESTree.Program) => void;
};

export type RuleMeta = {
  type: 'problem' | 'suggestion' | 'layout';
  docs: { description: string; url: string; recommended?: boolean };
  messages: Record<string, string>;
  schema: unknown[];
  fixable?: 'code';
  hasSuggestions?: boolean;
  defaultOptions?: unknown[];
};

export type Rule = { meta: RuleMeta; create: (context: Context) => Listener };
