// @ts-check
import {
  getMetaObject,
  isExportStory,
  isFactoryStoryExport,
  namedExportIds,
  parseFactoryMeta,
  storyFilters,
} from '../csf.js';
import { defineRule, firstStatement, importsStoriesOf } from '../utils.js';

/** @import { TSESTree } from '@typescript-eslint/types' */

export default defineRule(
  'story-exports',
  {
    type: 'problem',
    docs: { description: 'A story file must contain at least one story export' },
    messages: {
      shouldHaveStoryExport: 'The file should have at least one story export',
      shouldHaveStoryExportWithFilters:
        'The file should have at least one story export. Make sure the includeStories/excludeStories you defined are correct, otherwise web-catalog will not use any stories for this file.',
    },
    schema: [],
  },
  (context) => {
    let hasStoriesOf = false;
    /** @type {TSESTree.ObjectExpression | null} */
    let meta = null;
    let isFactory = false;
    /** @type {TSESTree.Identifier[]} */
    const exported = [];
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
        exported.push(...namedExportIds(node));
      },
      'Program:exit'(program) {
        if (hasStoriesOf || (meta === null && !isFactory)) return;
        const filters = storyFilters(meta);
        const stories = exported.filter(
          (id) => isExportStory(id.name, filters) && (!isFactory || isFactoryStoryExport(id)),
        );
        if (stories.length > 0) return;
        const filtered =
          filters.includeStories !== undefined || filters.excludeStories !== undefined;
        context.report({
          node: firstStatement(program),
          messageId: filtered ? 'shouldHaveStoryExportWithFilters' : 'shouldHaveStoryExport',
        });
      },
    };
  },
);
