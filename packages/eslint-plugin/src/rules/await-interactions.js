// @ts-check
import { TEST_MODULES, defineRule } from '../utils.js';

/** @import { TSESTree } from '@typescript-eslint/types' */
/** @import { Node } from '../types' */

/** Calls that return a promise in a play function. `findBy*` queries are added by prefix. */
const AWAITED = new Set([
  'waitFor',
  'waitForElementToBeRemoved',
  'wait',
  'waitForElement',
  'waitForDomChange',
  'userEvent',
  'play',
]);
const shouldAwait = (/** @type {string} */ name) => AWAITED.has(name) || name.startsWith('findBy');

/** Where `userEvent` may come from for the rule to apply (a `userEvent` from elsewhere is left alone). */
const USER_EVENT_MODULES = new Set([...TEST_MODULES, '@storybook/testing-library']);

/**
 * The identifier naming the call that should be awaited, or null.
 * @param {TSESTree.CallExpression} node
 * @returns {TSESTree.Identifier | null}
 */
function awaitedMethod(node) {
  const { callee, parent } = node;
  // `() => userEvent.click(…)` and `return userEvent.click(…)` hand the promise on
  if (parent.type === 'ArrowFunctionExpression' || parent.type === 'ReturnStatement') return null;
  if (callee.type === 'Identifier') return shouldAwait(callee.name) ? callee : null;
  // `Other.play!(…)`
  if (callee.type === 'TSNonNullExpression') {
    const inner = callee.expression;
    if (
      inner.type === 'MemberExpression' &&
      inner.property.type === 'Identifier' &&
      shouldAwait(inner.property.name)
    ) {
      return inner.property;
    }
    return null;
  }
  if (callee.type !== 'MemberExpression') return null;
  const { object, property } = callee;
  // `userEvent.click(…)`
  if (object.type === 'Identifier' && shouldAwait(object.name)) return object;
  if (property.type !== 'Identifier') return null;
  // `canvas.findByRole(…)`, `Other.play(…)`
  if (shouldAwait(property.name)) return property;
  // `expect(…).toBeVisible()`
  const isExpect =
    object.type === 'CallExpression' &&
    object.callee.type === 'Identifier' &&
    object.callee.name === 'expect';
  return isExpect ? property : null;
}

/**
 * @param {Node} node
 * @returns {TSESTree.FunctionLike | undefined}
 */
function enclosingFunction(node) {
  const { parent } = node;
  if (parent === undefined || parent.type === 'Program') return undefined;
  if (
    parent.type === 'ArrowFunctionExpression' ||
    parent.type === 'FunctionExpression' ||
    parent.type === 'FunctionDeclaration'
  ) {
    return parent;
  }
  return enclosingFunction(parent);
}

/**
 * Where `async ` goes: before the function, or before the key of a method (`play() {}`), whose
 * function node starts at the parameters.
 * @param {TSESTree.FunctionLike} fn
 * @returns {Node}
 */
function asyncTarget(fn) {
  const { parent } = fn;
  return parent.type === 'Property' && parent.method ? parent : fn;
}

export default defineRule(
  'await-interactions',
  {
    type: 'problem',
    fixable: 'code',
    hasSuggestions: true,
    docs: { description: 'Interactions should be awaited' },
    messages: {
      interactionShouldBeAwaited: 'Interaction should be awaited: {{method}}',
      fixSuggestion: 'Add `await` to method',
    },
    schema: [],
  },
  (context) => {
    let foreignUserEvent = false;
    /** @type {{ node: TSESTree.CallExpression, method: TSESTree.Identifier }[]} */
    const found = [];
    return {
      ImportDeclaration(node) {
        const local = node.specifiers.some((s) => s.local.name === 'userEvent');
        if (local && !USER_EVENT_MODULES.has(node.source.value)) foreignUserEvent = true;
      },
      VariableDeclarator(node) {
        if (node.id.type === 'Identifier' && node.id.name === 'userEvent') foreignUserEvent = true;
      },
      CallExpression(node) {
        const method = awaitedMethod(node);
        if (method === null) return;
        if (
          node.parent.type === 'AwaitExpression' ||
          node.parent.parent?.type === 'AwaitExpression'
        )
          return;
        found.push({ node, method });
      },
      'Program:exit'() {
        if (foreignUserEvent) return;
        found.forEach(({ node, method }) => {
          const fn = enclosingFunction(node);
          /** @type {import('../types').FixFn} */
          const fix = (fixer) => [
            fixer.insertTextBefore(node, 'await '),
            ...(fn !== undefined && !fn.async
              ? [fixer.insertTextBefore(asyncTarget(fn), 'async ')]
              : []),
          ];
          context.report({
            node,
            messageId: 'interactionShouldBeAwaited',
            data: { method: method.name },
            fix,
            suggest: [{ messageId: 'fixSuggestion', fix }],
          });
        });
      },
    };
  },
);
