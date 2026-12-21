// @ts-check
import { TEST_MODULE, defineRule } from '../utils.js';

/** @import { TSESTree } from '@typescript-eslint/types' */
/** @import { Context, FixFn } from '../types' */

/**
 * Points the import at `@soroe/soroe/test`. A default import (`import userEvent from …`) becomes a
 * named one, since `@soroe/soroe/test` has no default export.
 * @param {Context} context
 * @param {TSESTree.ImportDeclaration} node
 * @returns {FixFn}
 */
function fixImport(context, node) {
  return function* fix(fixer) {
    const { source, specifiers } = node;
    yield fixer.replaceTextRange([source.range[0] + 1, source.range[1] - 1], TEST_MODULE);
    const first = specifiers[0];
    const last = specifiers.at(-1);
    if (
      first === undefined ||
      last === undefined ||
      !specifiers.some((s) => s.type === 'ImportDefaultSpecifier')
    ) {
      return;
    }
    const { text } = context.sourceCode;
    let end = last.range[1];
    const brace = text.indexOf('}', end - 1);
    if (brace !== -1 && brace <= node.range[1]) end = brace + 1;
    const names = text
      .slice(first.range[0], end)
      .replaceAll(/[{}]/gu, '')
      .replaceAll(/\s\s+/gu, ' ')
      .trim();
    yield fixer.replaceTextRange([first.range[0], end], `{ ${names} }`);
  };
}

export default defineRule(
  'use-storybook-testing-library',
  {
    type: 'suggestion',
    fixable: 'code',
    hasSuggestions: true,
    schema: [],
    docs: { description: 'Do not use testing-library directly on stories' },
    messages: {
      updateImports: 'Update imports',
      dontUseTestingLibraryDirectly:
        'Do not use `{{library}}` directly in the story. You should import the functions from `@soroe/soroe/test` instead.',
    },
  },
  (context) => ({
    ImportDeclaration(node) {
      const library = node.source.value;
      if (!library.includes('@testing-library')) return;
      const fix = fixImport(context, node);
      context.report({
        node,
        messageId: 'dontUseTestingLibraryDirectly',
        data: { library },
        fix,
        suggest: [{ messageId: 'updateImports', fix }],
      });
    },
  }),
);
