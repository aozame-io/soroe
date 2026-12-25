// @ts-check
import { getMetaObject } from '../csf.js';
import { defineRule } from '../utils.js';

/** @import { TSESTree } from '@typescript-eslint/types' */
/** @import { Context, FixFn, Node } from '../types' */

/**
 * The text of a node with the parentheses around it.
 * @param {Context} context
 * @param {Node} node
 */
function textWithParens(context, node) {
  const { sourceCode } = context;
  let [start, end] = node.range;
  let before = sourceCode.getTokenBefore({ range: [start, end] });
  let after = sourceCode.getTokenAfter({ range: [start, end] });
  // oxlint-disable-next-line no-restricted-syntax -- goes outward, pair by pair, as many as there are
  while (before?.value === '(' && after?.value === ')') {
    [start] = before.range;
    [, end] = after.range;
    before = sourceCode.getTokenBefore({ range: [start, end] });
    after = sourceCode.getTokenAfter({ range: [start, end] });
  }
  return sourceCode.text.slice(start, end);
}

/**
 * `{…} as Meta` -> `{…} satisfies Meta`; `const meta: Meta = {…}` -> `const meta = {…} satisfies Meta`.
 * @param {Context} context
 * @param {TSESTree.ObjectExpression} meta
 * @returns {FixFn | undefined}
 */
function fixFor(context, meta) {
  const { parent } = meta;
  if (parent.type === 'TSAsExpression') {
    return (fixer) => [
      fixer.replaceText(parent, textWithParens(context, meta)),
      fixer.insertTextAfter(parent, ` satisfies ${textWithParens(context, parent.typeAnnotation)}`),
    ];
  }
  if (parent.type !== 'VariableDeclarator' || parent.id.type !== 'Identifier') return undefined;
  const annotation = parent.id.typeAnnotation;
  if (annotation === undefined) return undefined;
  return (fixer) => [
    fixer.remove(annotation),
    fixer.insertTextAfter(meta, ` satisfies ${textWithParens(context, annotation.typeAnnotation)}`),
  ];
}

export default defineRule(
  'meta-satisfies-type',
  {
    type: 'problem',
    fixable: 'code',
    docs: { description: 'Meta should use `satisfies Meta`' },
    messages: { metaShouldSatisfyType: 'CSF Meta should use `satisfies` for type safety' },
    schema: [],
  },
  (context) => ({
    ExportDefaultDeclaration(node) {
      const meta = getMetaObject(context, node);
      if (meta === null || meta.parent.type === 'TSSatisfiesExpression') return;
      const fix = fixFor(context, meta);
      context.report({
        node: meta,
        messageId: 'metaShouldSatisfyType',
        ...(fix === undefined ? {} : { fix }),
      });
    },
  }),
);
