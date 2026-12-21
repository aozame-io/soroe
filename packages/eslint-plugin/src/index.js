// @ts-check
/**
 * eslint-plugin-web-catalog: the rules of eslint-plugin-storybook for web-catalog story files, under
 * the same names (`web-catalog/<rule>` instead of `storybook/<rule>`) and with the same configs.
 * Runs in ESLint (flat config, and `.eslintrc` for ESLint 8/9), oxlint (`jsPlugins`) and `bun lint`.
 */
import awaitInteractions from './rules/await-interactions.js';
import contextInPlayFunction from './rules/context-in-play-function.js';
import csfComponent from './rules/csf-component.js';
import defaultExports from './rules/default-exports.js';
import hierarchySeparator from './rules/hierarchy-separator.js';
import metaSatisfiesType from './rules/meta-satisfies-type.js';
import noRedundantStoryName from './rules/no-redundant-story-name.js';
import noRendererPackages from './rules/no-renderer-packages.js';
import noStoriesOf from './rules/no-stories-of.js';
import noTitlePropertyInMeta from './rules/no-title-property-in-meta.js';
import noUninstalledAddons from './rules/no-uninstalled-addons.js';
import preferPascalCase from './rules/prefer-pascal-case.js';
import staticCsfProperties from './rules/static-csf-properties.js';
import storyExports from './rules/story-exports.js';
import useStorybookExpect from './rules/use-storybook-expect.js';
import useStorybookTestingLibrary from './rules/use-storybook-testing-library.js';

/** @import { Rule } from './types' */

/** Kept equal to package.json by tests/plugin.test.ts (a JSON import would need Node 22's import attributes). */
export const meta = { name: 'eslint-plugin-web-catalog', version: '0.0.1' };

/** @type {Record<string, Rule>} */
export const rules = {
  'await-interactions': awaitInteractions,
  'context-in-play-function': contextInPlayFunction,
  'csf-component': csfComponent,
  'default-exports': defaultExports,
  'hierarchy-separator': hierarchySeparator,
  'meta-satisfies-type': metaSatisfiesType,
  'no-redundant-story-name': noRedundantStoryName,
  'no-renderer-packages': noRendererPackages,
  'no-stories-of': noStoriesOf,
  'no-title-property-in-meta': noTitlePropertyInMeta,
  'no-uninstalled-addons': noUninstalledAddons,
  'prefer-pascal-case': preferPascalCase,
  'static-csf-properties': staticCsfProperties,
  'story-exports': storyExports,
  'use-storybook-expect': useStorybookExpect,
  'use-storybook-testing-library': useStorybookTestingLibrary,
};

/** @type {{ meta: typeof meta, rules: typeof rules, configs: Record<string, unknown> }} */
const plugin = { meta, rules, configs: {} };

/** Story files, as in eslint-plugin-storybook (`*.stories.*` and `*.story.*`). */
export const STORY_FILES = [
  '**/*.stories.@(ts|tsx|js|jsx|mjs|cjs)',
  '**/*.story.@(ts|tsx|js|jsx|mjs|cjs)',
];
/** web-catalog's main config (Storybook's `.storybook/main.*`). */
export const CONFIG_FILES = ['web-catalog.config.@(js|cjs|mjs|ts|mts|cts)'];

/** Rules other plugins would apply to stories by mistake (a `render` function is not a component). */
const OFF = { 'react-hooks/rules-of-hooks': 'off', 'import-x/no-anonymous-default-export': 'off' };

/** @typedef {'error' | 'warn' | 'off'} Severity */

/** @type {Record<string, Record<string, Severity>>} rules of each config, for story files */
const STORY_RULES = {
  csf: {
    'web-catalog/csf-component': 'warn',
    'web-catalog/default-exports': 'error',
    'web-catalog/hierarchy-separator': 'warn',
    'web-catalog/no-redundant-story-name': 'warn',
    'web-catalog/static-csf-properties': 'error',
    'web-catalog/story-exports': 'error',
  },
  'csf-strict': {
    'web-catalog/no-stories-of': 'error',
    'web-catalog/no-title-property-in-meta': 'error',
  },
  'addon-interactions': {
    'web-catalog/await-interactions': 'error',
    'web-catalog/context-in-play-function': 'error',
    'web-catalog/use-storybook-expect': 'error',
    'web-catalog/use-storybook-testing-library': 'error',
  },
  recommended: {
    'web-catalog/await-interactions': 'error',
    'web-catalog/context-in-play-function': 'error',
    'web-catalog/default-exports': 'error',
    'web-catalog/hierarchy-separator': 'warn',
    'web-catalog/no-redundant-story-name': 'warn',
    'web-catalog/no-renderer-packages': 'error',
    'web-catalog/prefer-pascal-case': 'warn',
    'web-catalog/static-csf-properties': 'error',
    'web-catalog/story-exports': 'error',
    'web-catalog/use-storybook-expect': 'error',
    'web-catalog/use-storybook-testing-library': 'error',
  },
};
const CONFIG_RULES = { 'web-catalog/no-uninstalled-addons': /** @type {Severity} */ ('error') };

/** @param {string} name */
const storyRules = (name) => ({ ...OFF, ...STORY_RULES[name] });

/**
 * A flat config: the plugin, the story rules, and the main config rule.
 * @param {string} name
 */
function flat(name) {
  return [
    { name: `web-catalog:${name}:setup`, plugins: { 'web-catalog': plugin } },
    { name: `web-catalog:${name}:stories-rules`, files: STORY_FILES, rules: storyRules(name) },
    { name: `web-catalog:${name}:main-rules`, files: CONFIG_FILES, rules: CONFIG_RULES },
  ];
}

/**
 * An `.eslintrc` config (ESLint 8 and 9 with ESLINT_USE_FLAT_CONFIG=false).
 * @param {string} name
 */
function legacy(name) {
  return {
    plugins: ['web-catalog'],
    overrides: [
      { files: STORY_FILES, rules: storyRules(name) },
      { files: CONFIG_FILES, rules: CONFIG_RULES },
    ],
  };
}

/** `csf-strict` builds on `csf`, as in eslint-plugin-storybook. */
export const configs = Object.assign(plugin.configs, {
  csf: legacy('csf'),
  'csf-strict': {
    extends: ['plugin:web-catalog/csf'],
    overrides: [{ files: STORY_FILES, rules: storyRules('csf-strict') }],
  },
  'addon-interactions': legacy('addon-interactions'),
  recommended: legacy('recommended'),
  'flat/csf': flat('csf'),
  'flat/csf-strict': [
    ...flat('csf'),
    { name: 'web-catalog:csf-strict:rules', files: STORY_FILES, rules: storyRules('csf-strict') },
  ],
  'flat/addon-interactions': flat('addon-interactions'),
  'flat/recommended': flat('recommended'),
});

export default plugin;
