// @ts-check
import { onMeta } from '../csf.js';
import { defineRule, findProperty } from '../utils.js';

export default defineRule(
  'csf-component',
  {
    type: 'suggestion',
    docs: { description: 'The component property should be set' },
    messages: { missingComponentProperty: 'Missing component property.' },
    schema: [],
  },
  (context) =>
    onMeta(context, (meta, node) => {
      if (findProperty(meta, 'component') === undefined) {
        context.report({ node, messageId: 'missingComponentProperty' });
      }
    }),
);
