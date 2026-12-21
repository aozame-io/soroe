// @ts-check
/**
 * Component Story Format helpers: the meta object, CSF Factories calls, which exports are stories.
 *
 * @import { TSESTree } from '@typescript-eslint/types'
 * @import { Context, Listener, Node } from './types'
 */
import { findProperty, findVariable, isRegExpLiteral, isStringLiteral, unwrap } from './utils.js';

/**
 * The object literal of `export default {…}` or `export default meta` (`const meta = {…}`).
 * @param {Context} context
 * @param {TSESTree.ExportDefaultDeclaration} node
 * @returns {TSESTree.ObjectExpression | null}
 */
export function getMetaObject(context, node) {
  /** @type {Node | null | undefined} */
  let meta = node.declaration;
  if (meta.type === 'Identifier') {
    const def = findVariable(context, node, meta.name)?.defs.find(
      (d) => d.node.type === 'VariableDeclarator',
    );
    meta = def?.node.type === 'VariableDeclarator' ? def.node.init : null;
  }
  if (meta === null) return null;
  const object = unwrap(meta);
  return object.type === 'ObjectExpression' ? object : null;
}

/** `.storybook/preview`, `.web-catalog/preview.ts`, `../catalog.preview`… */
const PREVIEW_PATH = /\/(?:catalog\.)?preview(?:\.(?:[cm]?js|jsx|[cm]?ts|tsx))?$/u;

/**
 * `<expr>.type<…>()` chains in front of `.meta(` / `.story(`.
 * @param {Node} node
 * @returns {Node}
 */
function withoutTypeCalls(node) {
  let current = node;
  while (
    current.type === 'CallExpression' &&
    current.arguments.length === 0 &&
    current.callee.type === 'MemberExpression' &&
    !current.callee.computed &&
    current.callee.property.type === 'Identifier' &&
    current.callee.property.name === 'type'
  ) {
    current = current.callee.object;
  }
  return current;
}

/**
 * `preview.meta({…})` (CSF Factories). `null` when the call is not one; otherwise whether `preview`
 * is imported from a preview file, and the meta object when it can be read.
 * @param {Context} context
 * @param {TSESTree.CallExpression} node
 * @returns {{ validPreviewImport: boolean, metaObject: TSESTree.ObjectExpression | null } | null}
 */
export function parseFactoryMeta(context, node) {
  const { callee } = node;
  if (callee.type !== 'MemberExpression' || callee.computed) return null;
  if (callee.property.type !== 'Identifier' || callee.property.name !== 'meta') return null;
  const root = withoutTypeCalls(callee.object);
  if (root.type !== 'Identifier') return null;
  const parent = findVariable(context, root, root.name)?.defs.find(
    (d) => d.parent?.type === 'ImportDeclaration',
  )?.parent;
  if (parent?.type !== 'ImportDeclaration') return null;
  if (!PREVIEW_PATH.test(parent.source.value)) {
    return root.name === 'preview' ? { validPreviewImport: false, metaObject: null } : null;
  }
  const [argument] = node.arguments;
  /** @type {Node | null} */
  let resolved = argument ?? null;
  if (argument?.type === 'Identifier') resolved = constantInit(context, argument) ?? argument;
  const object = resolved === null ? null : unwrap(resolved);
  return {
    validPreviewImport: true,
    metaObject: object?.type === 'ObjectExpression' ? object : null,
  };
}

/**
 * The initializer of a `const` that is never reassigned.
 * @param {Context} context
 * @param {TSESTree.Identifier} identifier
 * @returns {TSESTree.Expression | null}
 */
function constantInit(context, identifier) {
  const variable = findVariable(context, identifier, identifier.name);
  const def = variable?.defs.length === 1 ? variable.defs[0] : undefined;
  if (def?.node.type !== 'VariableDeclarator' || def.node.init === null) return null;
  return variable?.references.some((ref) => ref.isWrite() && ref.init !== true) === true
    ? null
    : def.node.init;
}

/**
 * `meta.story(…)` or `Primary.extend(…)`.
 * @param {Node | null | undefined} node
 * @returns {node is TSESTree.CallExpression & { callee: TSESTree.MemberExpressionNonComputedName }}
 */
export function isFactoryStoryCall(node) {
  if (node?.type !== 'CallExpression') return false;
  const { callee } = node;
  if (callee.type !== 'MemberExpression' || callee.computed) return false;
  return (
    withoutTypeCalls(callee.object).type === 'Identifier' &&
    (callee.property.name === 'story' || callee.property.name === 'extend')
  );
}

/**
 * `export { A }`, or `export const A = meta.story(…)`.
 * @param {TSESTree.Identifier} id
 */
export function isFactoryStoryExport(id) {
  const { parent } = id;
  if (parent.type === 'ExportSpecifier') return true;
  return (
    parent.type === 'VariableDeclarator' &&
    parent.init !== null &&
    isFactoryStoryCall(unwrap(parent.init))
  );
}

/**
 * The identifiers a named export declares: `export const A = …, B = …`, `export function C`, `export { D }`.
 * @param {TSESTree.ExportNamedDeclaration} node
 * @returns {TSESTree.Identifier[]}
 */
export function namedExportIds(node) {
  const { declaration } = node;
  if (declaration === null) {
    return node.specifiers.flatMap((s) => (s.exported.type === 'Identifier' ? [s.exported] : []));
  }
  if (declaration.type === 'VariableDeclaration') {
    return declaration.declarations.flatMap((d) => (d.id.type === 'Identifier' ? [d.id] : []));
  }
  return declaration.type === 'FunctionDeclaration' && declaration.id !== null
    ? [declaration.id]
    : [];
}

/** @typedef {{ includeStories?: string[] | RegExp, excludeStories?: string[] | RegExp }} StoryFilters */

/**
 * `includeStories` / `excludeStories` as web-catalog's indexer reads them: an array of strings or a
 * regular expression literal. Anything else is ignored there, so it is ignored here too.
 * @param {TSESTree.ObjectExpression | null | undefined} meta
 * @returns {StoryFilters}
 */
export function storyFilters(meta) {
  /** @type {StoryFilters} */
  const filters = {};
  if (meta === null || meta === undefined) return filters;
  for (const key of /** @type {const} */ (['includeStories', 'excludeStories'])) {
    const value = findProperty(meta, key)?.value;
    if (isRegExpLiteral(value)) {
      filters[key] = new RegExp(value.regex.pattern, value.regex.flags);
    } else if (value?.type === 'ArrayExpression' && value.elements.every(isStringLiteral)) {
      filters[key] = value.elements.map((e) => /** @type {TSESTree.StringLiteral} */ (e).value);
    }
  }
  return filters;
}

/**
 * @param {string[] | RegExp | undefined} filter
 * @param {string} key
 */
function matches(filter, key) {
  if (filter === undefined) return undefined;
  return Array.isArray(filter) ? filter.includes(key) : filter.test(key);
}

/**
 * Whether a named export is a story, as web-catalog's indexer decides (`__`-prefixed names never are).
 * @param {string} key
 * @param {StoryFilters} filters
 */
export function isExportStory(key, filters) {
  if (key === 'default' || key.startsWith('__')) return false;
  if (matches(filters.includeStories, key) === false) return false;
  return matches(filters.excludeStories, key) !== true;
}

/**
 * The name the sidebar shows for an export: `PrimaryButton` -> `Primary Button`. Same as web-catalog.
 * @param {string} key
 */
export function storyNameFromExport(key) {
  return key
    .replaceAll('_', ' ')
    .replaceAll('-', ' ')
    .replaceAll('.', ' ')
    .replaceAll(/([^\n])([A-Z])([a-z])/gu, '$1 $2$3')
    .replaceAll(/([a-z])([A-Z])/gu, '$1 $2')
    .replaceAll(/([A-Za-z])(\d)/gu, '$1 $2')
    .replaceAll(/(\d)([A-Za-z])/gu, '$1 $2')
    .replaceAll(
      /(\s|^)(\w)/gu,
      (_match, /** @type {string} */ space, /** @type {string} */ c) =>
        `${space}${c.toUpperCase()}`,
    )
    .replaceAll(/ +/gu, ' ')
    .trim();
}

/**
 * Calls `check` with the meta object of `export default {…}` and of `preview.meta({…})`.
 * @param {Context} context
 * @param {(meta: TSESTree.ObjectExpression, node: Node) => void} check
 * @returns {Listener}
 */
export function onMeta(context, check) {
  return {
    ExportDefaultDeclaration(node) {
      const meta = getMetaObject(context, node);
      if (meta !== null) check(meta, node);
    },
    CallExpression(node) {
      const meta = parseFactoryMeta(context, node)?.metaObject;
      if (meta !== null && meta !== undefined) check(meta, node);
    },
  };
}
