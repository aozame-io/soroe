// @ts-check
import { defineRule } from '../utils.js';

/** @import { TSESTree } from '@typescript-eslint/types' */
/** @import { Node } from '../types' */

/**
 * `Other.play(…)` or `Other.play!(…)`.
 * @param {TSESTree.CallExpression} node
 */
function callsPlay(node) {
  const callee = node.callee.type === 'TSNonNullExpression' ? node.callee.expression : node.callee;
  return (
    callee.type === 'MemberExpression' &&
    callee.property.type === 'Identifier' &&
    callee.property.name === 'play'
  );
}

/**
 * The name the enclosing arrow function gives its context: `(context) =>`, `({ context }) =>` or
 * `({ canvas, ...rest }) =>`.
 * @param {Node | null | undefined} node ESLint gives the Program a `null` parent
 * @returns {string | undefined}
 */
function contextName(node) {
  if (node === undefined || node === null) return undefined;
  if (node.type !== 'ArrowFunctionExpression') return contextName(node.parent);
  const [param] = node.params;
  if (param?.type === 'Identifier') return param.name;
  if (param?.type !== 'ObjectPattern') return undefined;
  const named = param.properties.some(
    (p) => p.type === 'Property' && p.key.type === 'Identifier' && p.key.name === 'context',
  );
  if (named) return 'context';
  const rest = param.properties.find((p) => p.type === 'RestElement');
  return rest?.argument.type === 'Identifier' ? rest.argument.name : undefined;
}

/** @param {TSESTree.CallExpression} node */
function passesContext(node) {
  const [first] = node.arguments;
  if (first === undefined) return false;
  const name = contextName(node);
  if (name === undefined) return false;
  if (node.arguments.length === 1 && first.type === 'Identifier' && first.name === name)
    return true;
  return (
    first.type === 'ObjectExpression' &&
    first.properties.some(
      (p) =>
        p.type === 'SpreadElement' && p.argument.type === 'Identifier' && p.argument.name === name,
    )
  );
}

export default defineRule(
  'context-in-play-function',
  {
    type: 'problem',
    docs: { description: 'Pass a context when invoking play function of another story' },
    messages: {
      passContextToPlayFunction: 'Pass a context when invoking play function of another story',
    },
    schema: [],
  },
  (context) => ({
    CallExpression(node) {
      if (callsPlay(node) && !passesContext(node)) {
        context.report({ node, messageId: 'passContextToPlayFunction' });
      }
    },
  }),
);
