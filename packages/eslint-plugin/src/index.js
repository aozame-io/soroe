// @ts-check
/**
 * @soroe/eslint-plugin: the rules of eslint-plugin-storybook for soroe story files, under
 * the same names (`@soroe/<rule>` instead of `storybook/<rule>`) and with the same configs.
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
export const meta = { name: '@soroe/eslint-plugin', version: '0.1.0-alpha.10' };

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
/** soroe's main config (Storybook's `.storybook/main.*`). */
export const CONFIG_FILES = ['soroe.config.@(js|cjs|mjs|ts|mts|cts)'];

/** Rules other plugins would apply to stories by mistake (a `render` function is not a component). */
const OFF = { 'react-hooks/rules-of-hooks': 'off', 'import-x/no-anonymous-default-export': 'off' };

/** @typedef {'error' | 'warn' | 'off'} Severity */

/** @type {Record<string, Record<string, Severity>>} rules of each config, for story files */
const STORY_RULES = {
  csf: {
    '@soroe/csf-component': 'warn',
    '@soroe/default-exports': 'error',
    '@soroe/hierarchy-separator': 'warn',
    '@soroe/no-redundant-story-name': 'warn',
    '@soroe/static-csf-properties': 'error',
    '@soroe/story-exports': 'error',
  },
  'csf-strict': {
    '@soroe/no-stories-of': 'error',
    '@soroe/no-title-property-in-meta': 'error',
  },
  'addon-interactions': {
    '@soroe/await-interactions': 'error',
    '@soroe/context-in-play-function': 'error',
    '@soroe/use-storybook-expect': 'error',
    '@soroe/use-storybook-testing-library': 'error',
  },
  recommended: {
    '@soroe/await-interactions': 'error',
    '@soroe/context-in-play-function': 'error',
    '@soroe/default-exports': 'error',
    '@soroe/hierarchy-separator': 'warn',
    '@soroe/no-redundant-story-name': 'warn',
    '@soroe/no-renderer-packages': 'error',
    '@soroe/prefer-pascal-case': 'warn',
    '@soroe/static-csf-properties': 'error',
    '@soroe/story-exports': 'error',
    '@soroe/use-storybook-expect': 'error',
    '@soroe/use-storybook-testing-library': 'error',
  },
};
const CONFIG_RULES = { '@soroe/no-uninstalled-addons': /** @type {Severity} */ ('error') };

/** @param {string} name */
const storyRules = (name) => ({ ...OFF, ...STORY_RULES[name] });

/**
 * A flat config: the plugin, the story rules, and the main config rule.
 * @param {string} name
 */
function flat(name) {
  return [
    { name: `@soroe:${name}:setup`, plugins: { '@soroe': plugin } },
    { name: `@soroe:${name}:stories-rules`, files: STORY_FILES, rules: storyRules(name) },
    { name: `@soroe:${name}:main-rules`, files: CONFIG_FILES, rules: CONFIG_RULES },
  ];
}

/**
 * An `.eslintrc` config (ESLint 8 and 9 with ESLINT_USE_FLAT_CONFIG=false).
 * @param {string} name
 */
function legacy(name) {
  return {
    plugins: ['@soroe'],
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
    extends: ['plugin:@soroe/csf'],
    overrides: [{ files: STORY_FILES, rules: storyRules('csf-strict') }],
  },
  'addon-interactions': legacy('addon-interactions'),
  recommended: legacy('recommended'),
  'flat/csf': flat('csf'),
  'flat/csf-strict': [
    ...flat('csf'),
    { name: '@soroe:csf-strict:rules', files: STORY_FILES, rules: storyRules('csf-strict') },
  ],
  'flat/addon-interactions': flat('addon-interactions'),
  'flat/recommended': flat('recommended'),
});

export default plugin;
