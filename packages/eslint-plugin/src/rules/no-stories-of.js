// @ts-check
import { defineRule, importsStoriesOf } from '../utils.js';

export default defineRule(
  'no-stories-of',
  {
    type: 'problem',
    docs: { description: 'storiesOf is not supported; use CSF instead.' },
    messages: { doNotUseStoriesOf: 'storiesOf is not supported; use CSF instead.' },
    schema: [],
  },
  (context) => ({
    ImportSpecifier(node) {
      if (importsStoriesOf(node)) context.report({ node, messageId: 'doNotUseStoriesOf' });
    },
  }),
);
