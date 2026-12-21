// @ts-check
import { onMeta } from '../csf.js';
import { defineRule, findProperty } from '../utils.js';

export default defineRule(
  'hierarchy-separator',
  {
    type: 'problem',
    fixable: 'code',
    hasSuggestions: true,
    docs: { description: 'Deprecated hierarchy separator in title property' },
    messages: {
      useCorrectSeparators: 'Use correct separators',
      deprecatedHierarchySeparator:
        'Deprecated hierarchy separator in title property: {{metaTitle}}.',
    },
    schema: [],
  },
  (context) =>
    onMeta(context, (meta) => {
      const title = findProperty(meta, 'title');
      if (title?.value.type !== 'Literal') return;
      const { value } = title;
      const raw = context.sourceCode.getText(value);
      if (!raw.includes('|')) return;
      /** @type {import('../types').FixFn} */
      const fix = (fixer) => fixer.replaceText(value, raw.replaceAll('|', '/'));
      context.report({
        node: title,
        messageId: 'deprecatedHierarchySeparator',
        data: { metaTitle: raw },
        fix,
        suggest: [{ messageId: 'useCorrectSeparators', fix }],
      });
    }),
);
