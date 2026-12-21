// @ts-check
import {
  getMetaObject,
  isExportStory,
  isFactoryStoryCall,
  parseFactoryMeta,
  storyFilters,
} from '../csf.js';
import {
  defineRule,
  isRegExpLiteral,
  isStringLiteral,
  staticKey,
  topLevelInit,
  unwrap,
} from '../utils.js';

/** @import { TSESTree } from '@typescript-eslint/types' */
/** @import { Context, Node } from '../types' */

/** @param {Node} node */
const isStringArray = (node) =>
  node.type === 'ArrayExpression' && node.elements.every(isStringLiteral);

const TAGS = { isValid: isStringArray, expected: 'an inline array of string literals' };

/**
 * What web-catalog's indexer can read without running the file. It reads the text of the object
 * literal, so (unlike Storybook) a `const` holding the value is not followed.
 * @type {Record<string, { isValid: (node: Node) => boolean, expected: string }>}
 */
const META = {
  title: {
    // `'Button' as const` too: the indexer drops a trailing `as const`
    isValid: (node) => isStringLiteral(node.type === 'TSAsExpression' ? node.expression : node),
    expected: 'a string literal',
  },
  id: { isValid: isStringLiteral, expected: 'a string literal' },
  tags: TAGS,
  includeStories: {
    isValid: (node) => isRegExpLiteral(node) || isStringArray(node),
    expected: 'a regular expression literal or an inline array of string literals',
  },
  excludeStories: {
    isValid: (node) => isRegExpLiteral(node) || isStringArray(node),
    expected: 'a regular expression literal or an inline array of string literals',
  },
};
/** @type {typeof META} */
const STORY = { tags: TAGS };

/**
 * @param {Context} context
 * @param {TSESTree.ObjectExpression} object
 * @param {typeof META} checks
 */
function checkObject(context, object, checks) {
  const lastSpread = object.properties.findLastIndex((p) => p.type === 'SpreadElement');
  object.properties.forEach((property, index) => {
    if (property.type !== 'Property') return;
    const name = staticKey(property);
    const check = name === undefined || !Object.hasOwn(checks, name) ? undefined : checks[name];
    if (name === undefined || check === undefined) return;
    if (!check.isValid(property.value)) {
      context.report({
        node: property,
        messageId: 'dynamicProperty',
        data: { property: name, expected: check.expected },
      });
      return;
    }
    const spread = object.properties[lastSpread];
    if (index > lastSpread || spread === undefined) return;
    context.report({
      node: property,
      messageId: 'propertyBeforeSpread',
      data: { property: name },
      suggest: [
        {
          messageId: 'movePropertyAfterSpread',
          data: { property: name },
          fix: (fixer) => {
            const next = context.sourceCode.getTokenAfter(property);
            const end = next?.value === ',' ? next.range[1] : property.range[1];
            return [
              fixer.removeRange([property.range[0], end]),
              fixer.insertTextAfter(spread, `, ${context.sourceCode.getText(property)}`),
            ];
          },
        },
      ],
    });
  });
}

export default defineRule(
  'static-csf-properties',
  {
    type: 'problem',
    hasSuggestions: true,
    docs: { description: 'CSF properties that web-catalog reads statically must be analyzable' },
    messages: {
      dynamicProperty:
        'web-catalog indexes stories without running them, so `{{property}}` must be {{expected}}. A dynamic value breaks indexing for this file.',
      propertyBeforeSpread:
        'web-catalog reads `{{property}}` statically, but a later spread can override it at runtime. Move it after the spread so the index matches what renders.',
      movePropertyAfterSpread: 'Move `{{property}}` after the spread',
      unresolvableFactoryMeta:
        '`.meta()` must be given an inline object literal (or a `const` in this file holding one); otherwise web-catalog indexes this file as if the meta were empty.',
      invalidPreviewImport:
        'The `preview` factory must be imported from your preview file (`.web-catalog/preview`); web-catalog cannot index this file otherwise.',
      tagsAssignment:
        'web-catalog reads story tags from the story object only. Write `tags: [...]` inside the story instead of assigning `{{story}}.tags`.',
    },
    schema: [],
  },
  (context) => {
    /** @type {TSESTree.ObjectExpression | null} */
    let meta = null;
    let isFactory = false;
    /** @type {{ name: string, object: TSESTree.ObjectExpression, isFactory: boolean }[]} */
    const stories = [];
    /** @type {Map<string, boolean>} export name -> made with `meta.story()` */
    const exported = new Map();
    /** @type {{ name: string, node: TSESTree.ExpressionStatement }[]} */
    const tagAssignments = [];

    /**
     * @param {string} name
     * @param {Node} init
     */
    const collect = (name, init) => {
      let story = unwrap(init);
      const factory = isFactoryStoryCall(story);
      if (factory) exported.set(name, true);
      if (factory && story.type === 'CallExpression' && story.arguments[0] !== undefined)
        story = story.arguments[0];
      if (story.type === 'ObjectExpression')
        stories.push({ name, object: story, isFactory: factory });
    };
    /** @param {TSESTree.ObjectExpression} object */
    const setMeta = (object) => {
      meta = object;
      checkObject(context, object, META);
    };

    return {
      ExportDefaultDeclaration(node) {
        const object = getMetaObject(context, node);
        if (object !== null) setMeta(object);
      },
      CallExpression(node) {
        const factory = parseFactoryMeta(context, node);
        if (factory === null) return;
        if (!factory.validPreviewImport) {
          context.report({ node, messageId: 'invalidPreviewImport' });
          return;
        }
        isFactory = true;
        if (factory.metaObject === null) {
          context.report({ node: node.arguments[0] ?? node, messageId: 'unresolvableFactoryMeta' });
        } else {
          setMeta(factory.metaObject);
        }
      },
      ExportNamedDeclaration(node) {
        const { declaration } = node;
        if (declaration?.type === 'VariableDeclaration') {
          for (const { id, init } of declaration.declarations) {
            if (id.type !== 'Identifier' || init === null) continue;
            exported.set(id.name, false);
            collect(id.name, init);
          }
          return;
        }
        if (declaration?.type === 'FunctionDeclaration' && declaration.id !== null) {
          exported.set(declaration.id.name, false);
          return;
        }
        for (const specifier of node.specifiers) {
          if (specifier.exportKind === 'type' || specifier.local.type !== 'Identifier') continue;
          const name =
            specifier.exported.type === 'Identifier'
              ? specifier.exported.name
              : specifier.exported.value;
          const init = topLevelInit(context.sourceCode.ast, specifier.local.name);
          if (init === null) continue;
          const object = unwrap(init);
          if (name === 'default') {
            if (object.type === 'ObjectExpression') setMeta(object);
          } else {
            exported.set(name, false);
            collect(name, object);
          }
        }
      },
      ExpressionStatement(node) {
        const { expression } = node;
        if (node.parent.type !== 'Program' || expression.type !== 'AssignmentExpression') return;
        const { left } = expression;
        if (left.type !== 'MemberExpression' || left.object.type !== 'Identifier') return;
        if (left.property.type === 'Identifier' && left.property.name === 'tags') {
          tagAssignments.push({ name: left.object.name, node });
        }
      },
      'Program:exit'() {
        if (meta === null && !isFactory) return;
        const filters = storyFilters(meta);
        for (const story of stories) {
          if (isExportStory(story.name, filters) && story.isFactory === isFactory) {
            checkObject(context, story.object, STORY);
          }
        }
        for (const { name, node } of tagAssignments) {
          if (exported.get(name) !== isFactory || !isExportStory(name, filters)) continue;
          context.report({ node, messageId: 'tagsAssignment', data: { story: name } });
        }
      },
    };
  },
);
