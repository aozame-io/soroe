// @ts-check
import { parseFactoryMeta } from '../csf.js';
import { defineRule, firstStatement, importsStoriesOf } from '../utils.js';

/** @import { TSESTree } from '@typescript-eslint/types' */

/**
 * `Button` for `Button.stories.tsx`, when the file imports `Button` from `./Button…`.
 * @param {TSESTree.Program} program
 * @param {string} filename
 * @returns {string | null}
 */
function componentName(program, filename) {
  const name = filename.split(/[\\/]/u).at(-1)?.split('.')[0] ?? '';
  const imported = program.body.some(
    (statement) =>
      statement.type === 'ImportDeclaration' &&
      statement.source.value.startsWith(`./${name}`) &&
      statement.specifiers.some((s) => s.local.name === name),
  );
  return imported ? name : null;
}

export default defineRule(
  'default-exports',
  {
    type: 'problem',
    fixable: 'code',
    hasSuggestions: true,
    docs: { description: 'Story files should have a default export' },
    messages: {
      shouldHaveDefaultExport: 'The file should have a default export.',
      fixSuggestion: 'Add default export',
    },
    schema: [],
  },
  (context) => {
    let hasDefaultExport = false;
    let isFactory = false;
    let hasStoriesOf = false;
    return {
      ImportSpecifier(node) {
        if (importsStoriesOf(node)) hasStoriesOf = true;
      },
      CallExpression(node) {
        if (parseFactoryMeta(context, node) !== null) isFactory = true;
      },
      ExportDefaultDeclaration() {
        hasDefaultExport = true;
      },
      ExportNamedDeclaration(node) {
        if (
          node.specifiers.some(
            (s) => s.exported.type === 'Identifier' && s.exported.name === 'default',
          )
        ) {
          hasDefaultExport = true;
        }
      },
      'Program:exit'(program) {
        if (hasDefaultExport || isFactory || hasStoriesOf) return;
        const name = componentName(program, context.filename);
        const node = firstStatement(program);
        const text =
          name === null ? 'export default {}\n' : `export default { component: ${name} }\n`;
        /** @type {import('../types').FixFn} */
        const fix = (fixer) => fixer.insertTextBefore(node, text);
        context.report({
          node,
          messageId: 'shouldHaveDefaultExport',
          fix,
          suggest: [{ messageId: 'fixSuggestion', fix }],
        });
      },
    };
  },
);
