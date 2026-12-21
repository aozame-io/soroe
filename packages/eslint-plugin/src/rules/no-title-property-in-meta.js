// @ts-check
import { onMeta } from '../csf.js';
import { defineRule, findProperty, removeProperty } from '../utils.js';

export default defineRule(
  'no-title-property-in-meta',
  {
    type: 'problem',
    fixable: 'code',
    hasSuggestions: true,
    docs: { description: 'Do not define a title in meta' },
    messages: {
      removeTitleInMeta: 'Remove title property from meta',
      noTitleInMeta: 'CSF3 does not need a title in meta',
    },
    schema: [],
  },
  (context) =>
    onMeta(context, (meta) => {
      const title = findProperty(meta, 'title');
      if (title === undefined) return;
      context.report({
        node: title,
        messageId: 'noTitleInMeta',
        suggest: [{ messageId: 'removeTitleInMeta', fix: removeProperty(context, title) }],
      });
    }),
);
