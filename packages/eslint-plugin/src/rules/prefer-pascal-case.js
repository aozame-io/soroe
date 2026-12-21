// @ts-check
import {
  getMetaObject,
  isExportStory,
  isFactoryStoryExport,
  parseFactoryMeta,
  storyFilters,
} from '../csf.js';
import { defineRule, findVariable, importsStoriesOf } from '../utils.js';

/** @import { TSESTree } from '@typescript-eslint/types' */

const isPascalCase = (/** @type {string} */ name) => /^[A-Z]+(?:[a-z0-9]?)+/u.test(name);

/** `primary_button` / `primary-button` / `primaryButton` -> `PrimaryButton`. */
export function toPascalCase(/** @type {string} */ name) {
  return name
    .replaceAll(/[-_]+/gu, ' ')
    .replaceAll(/[^\w\s]/gu, '')
    .replaceAll(
      /\s+(.)(\w+)/gu,
      (_match, /** @type {string} */ first, /** @type {string} */ rest) =>
        `${first.toUpperCase()}${rest.toLowerCase()}`,
    )
    .replaceAll(/\s/gu, '')
    .replace(/\w/u, (c) => c.toUpperCase());
}

export default defineRule(
  'prefer-pascal-case',
  {
    type: 'suggestion',
    fixable: 'code',
    hasSuggestions: true,
    docs: { description: 'Stories should use PascalCase' },
    messages: {
      convertToPascalCase: 'Use pascal case',
      usePascalCase: 'The story should use PascalCase notation: {{name}}',
    },
    schema: [],
  },
  (context) => {
    /** @type {TSESTree.ObjectExpression | null} */
    let meta = null;
    let isFactory = false;
    let hasStoriesOf = false;
    /** @type {TSESTree.Identifier[]} */
    const exported = [];

    /** @param {TSESTree.Identifier} id */
    const check = (id) => {
      const { name } = id;
      if (name.startsWith('_') || isPascalCase(name)) return;
      context.report({
        node: id,
        messageId: 'usePascalCase',
        data: { name },
        suggest: [
          {
            messageId: 'convertToPascalCase',
            *fix(fixer) {
              const pascal = toPascalCase(name);
              const suffix = context.sourceCode.getText(id).slice(name.length);
              yield fixer.replaceText(id, pascal + suffix);
              for (const ref of findVariable(context, id, name)?.references ?? []) {
                if (ref.init !== true) yield fixer.replaceText(ref.identifier, pascal);
              }
            },
          },
        ],
      });
    };

    return {
      ImportSpecifier(node) {
        if (importsStoriesOf(node)) hasStoriesOf = true;
      },
      ExportDefaultDeclaration(node) {
        meta = getMetaObject(context, node);
      },
      CallExpression(node) {
        const factory = parseFactoryMeta(context, node);
        if (factory?.validPreviewImport !== true) return;
        isFactory = true;
        meta = factory.metaObject ?? meta;
      },
      ExportNamedDeclaration(node) {
        if (node.declaration?.type !== 'VariableDeclaration') return;
        for (const declarator of node.declaration.declarations) {
          if (declarator.id.type === 'Identifier') exported.push(declarator.id);
        }
      },
      'Program:exit'() {
        if (hasStoriesOf) return;
        const filters = storyFilters(meta);
        for (const id of exported) {
          if ((!isFactory || isFactoryStoryExport(id)) && isExportStory(id.name, filters))
            check(id);
        }
      },
    };
  },
);
