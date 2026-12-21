// @ts-check
import { defineRule } from '../utils.js';

/**
 * Storybook's renderer packages. In Storybook a story imports its framework package instead; in
 * soroe the types (`Meta`, `StoryObj`, `Preview`) come from `@soroe/soroe` itself.
 */
const RENDERERS = new Set([
  '@storybook/html',
  '@storybook/preact',
  '@storybook/react',
  '@storybook/server',
  '@storybook/svelte',
  '@storybook/vue3',
  '@storybook/web-components',
]);

export default defineRule(
  'no-renderer-packages',
  {
    type: 'problem',
    docs: { description: 'Do not import renderer packages directly in stories' },
    messages: {
      noRendererPackages:
        'Do not import renderer package "{{rendererPackage}}" directly. Import from "@soroe/soroe" instead.',
    },
    schema: [],
  },
  (context) => ({
    ImportDeclaration(node) {
      const rendererPackage = node.source.value;
      if (RENDERERS.has(rendererPackage)) {
        context.report({ node, messageId: 'noRendererPackages', data: { rendererPackage } });
      }
    },
  }),
);
