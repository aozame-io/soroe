// @ts-check
/**
 * Helpers shared by the rules: finding the meta object, CSF Factories calls, story exports.
 *
 * **Plain JS with JSDoc types.** ESLint and oxlint load plugins with Node, and Node does not strip
 * types from `.ts` files inside node_modules. The package has no dependencies: scopes, tokens and
 * fixes come from the rule context, which ESLint, oxlint's JS plugins and `bun lint` all provide.
 *
 * @import { TSESTree } from '@typescript-eslint/types'
 * @import { Context, Listener, Node, Rule, RuleMeta, Scope, Variable } from './types'
 */

const DOCS =
  'https://github.com/knowlege-camp/web-catalog/blob/main/docs/configure/integration/eslint-plugin.md';

/**
 * @param {string} name
 * @param {Omit<RuleMeta, 'docs'> & { docs: { description: string } }} meta
 * @param {(context: Context) => Listener} create
 * @returns {Rule}
 */
export function defineRule(name, meta, create) {
  return { meta: { ...meta, docs: { ...meta.docs, url: `${DOCS}#${name}` } }, create };
}

/** Where `expect`, `userEvent` and the queries come from in a story file. The first is ours. */
export const TEST_MODULE = 'web-catalog/test';
/** Also accepted, so stories written for Storybook pass unchanged. */
export const TEST_MODULES = new Set([TEST_MODULE, 'storybook/test', '@storybook/test']);

/**
 * Strips `as`, `satisfies`, `!` and `<T>x` around an expression.
 * @param {Node} node
 * @returns {Node}
 */
export function unwrap(node) {
  let current = node;
  while (
    current.type === 'TSAsExpression' ||
    current.type === 'TSSatisfiesExpression' ||
    current.type === 'TSNonNullExpression' ||
    current.type === 'TSTypeAssertion'
  ) {
    current = current.expression;
  }
  return current;
}

/**
 * The variable `name` as seen from `node`, walking up the scopes.
 * @param {Context} context
 * @param {Node} node
 * @param {string} name
 * @returns {Variable | undefined}
 */
export function findVariable(context, node, name) {
  /** @type {Scope | null} */
  let scope = context.sourceCode.getScope(node);
  while (scope !== null) {
    const found = scope.set.get(name);
    if (found !== undefined) return found;
    scope = scope.upper;
  }
  return undefined;
}

/**
 * The initializer of `const <name> = …` at the top of the file (exported or not).
 * @param {TSESTree.Program} program
 * @param {string} name
 * @returns {TSESTree.Expression | null}
 */
export function topLevelInit(program, name) {
  for (const statement of program.body) {
    const declaration =
      statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement;
    if (declaration?.type !== 'VariableDeclaration') continue;
    for (const declarator of declaration.declarations) {
      if (declarator.id.type === 'Identifier' && declarator.id.name === name)
        return declarator.init;
    }
  }
  return null;
}

/**
 * A property key as written, when it is static (`title`, `'title'`, `` `title` ``).
 * @param {TSESTree.ObjectLiteralElement} property
 * @returns {string | undefined}
 */
export function staticKey(property) {
  if (property.type !== 'Property') return undefined;
  const { key } = property;
  if (key.type === 'Literal')
    return typeof key.value === 'string' || typeof key.value === 'number'
      ? String(key.value)
      : undefined;
  if (key.type === 'Identifier' && !property.computed) return key.name;
  if (key.type === 'TemplateLiteral' && key.expressions.length === 0)
    return key.quasis[0]?.value.cooked ?? undefined;
  return undefined;
}

/**
 * The property `name` of an object literal (not a spread), when present.
 * @param {TSESTree.ObjectExpression} object
 * @param {string} name
 * @returns {TSESTree.Property | undefined}
 */
export function findProperty(object, name) {
  for (const property of object.properties) {
    if (property.type === 'Property' && staticKey(property) === name) return property;
  }
  return undefined;
}

/**
 * @param {Node | null | undefined} node
 * @returns {node is TSESTree.StringLiteral}
 */
export const isStringLiteral = (node) => node?.type === 'Literal' && typeof node.value === 'string';

/**
 * @param {Node | null | undefined} node
 * @returns {node is TSESTree.RegExpLiteral}
 */
export const isRegExpLiteral = (node) => node?.type === 'Literal' && 'regex' in node;

/**
 * The first statement that is not an import (where a missing default export or story is reported).
 * @param {TSESTree.Program} program
 * @returns {Node}
 */
export function firstStatement(program) {
  return program.body.find((n) => n.type !== 'ImportDeclaration') ?? program.body[0] ?? program;
}

/**
 * Whether the file imports `storiesOf` (the old API the CSF rules leave alone).
 * @param {TSESTree.ImportSpecifier} node
 */
export const importsStoriesOf = (node) => importedName(node) === 'storiesOf';

/**
 * @param {TSESTree.ImportSpecifier} node
 * @returns {string}
 */
export const importedName = (node) =>
  node.imported.type === 'Identifier' ? node.imported.name : node.imported.value;

/**
 * Removes an object property together with the comma after it.
 * @param {Context} context
 * @param {TSESTree.Property} property
 * @returns {import('./types').FixFn}
 */
export function removeProperty(context, property) {
  return (fixer) => {
    const next = context.sourceCode.getTokenAfter(property);
    return next?.value === ','
      ? fixer.removeRange([property.range[0], next.range[1]])
      : fixer.remove(property);
  };
}
