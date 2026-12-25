// @ts-check
import { TEST_MODULES, defineRule, importedName } from '../utils.js';

/** @import { TSESTree } from '@typescript-eslint/types' */

/** `expect` from these is the instrumented one the Interactions panel shows. */
const EXPECT_MODULES = new Set([...TEST_MODULES, '@storybook/jest']);

export default defineRule(
  'use-storybook-expect',
  {
    type: 'suggestion',
    schema: [],
    docs: { description: 'Use expect from `@soroe/soroe/test`' },
    messages: {
      useExpectFromStorybook:
        'Do not use global expect directly in the story. You should import it from `@soroe/soroe/test` instead.',
    },
  },
  (context) => {
    let imported = false;
    /** @type {TSESTree.Identifier[]} */
    const calls = [];
    return {
      ImportDeclaration(node) {
        if (
          EXPECT_MODULES.has(node.source.value) &&
          node.specifiers.some((s) => s.type === 'ImportSpecifier' && importedName(s) === 'expect')
        ) {
          imported = true;
        }
      },
      CallExpression(node) {
        if (node.callee.type === 'Identifier' && node.callee.name === 'expect')
          calls.push(node.callee);
      },
      'Program:exit'() {
        if (imported) return;
        calls.forEach((node) => {
          context.report({ node, messageId: 'useExpectFromStorybook' });
        });
      },
    };
  },
);
