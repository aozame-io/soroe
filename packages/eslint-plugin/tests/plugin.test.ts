import { describe, expect, test } from 'bun:test';

import manifest from '../package.json';
import plugin, { configs, meta, rules } from '../src/index';
import type { Rule } from '../src/types';

/** eslint-plugin-storybook 11.0.7: its rules and which config turns each on, by the same names. */
const STORYBOOK_RULES: Record<string, string[]> = {
  'await-interactions': ['addon-interactions', 'recommended'],
  'context-in-play-function': ['addon-interactions', 'recommended'],
  'csf-component': ['csf', 'csf-strict'],
  'default-exports': ['csf', 'csf-strict', 'recommended'],
  'hierarchy-separator': ['csf', 'csf-strict', 'recommended'],
  'meta-satisfies-type': [],
  'no-redundant-story-name': ['csf', 'csf-strict', 'recommended'],
  'no-renderer-packages': ['recommended'],
  'no-stories-of': ['csf-strict'],
  'no-title-property-in-meta': ['csf-strict'],
  'no-uninstalled-addons': ['addon-interactions', 'csf', 'csf-strict', 'recommended'],
  'prefer-pascal-case': ['recommended'],
  'static-csf-properties': ['csf', 'csf-strict', 'recommended'],
  'story-exports': ['csf', 'csf-strict', 'recommended'],
  'use-storybook-expect': ['addon-interactions', 'recommended'],
  'use-storybook-testing-library': ['addon-interactions', 'recommended'],
};
const NAMES = ['addon-interactions', 'csf', 'csf-strict', 'recommended'] as const;

type FlatConfig = {
  name: string;
  files?: string[];
  plugins?: Record<string, unknown>;
  rules?: Record<string, string>;
};

test('meta matches package.json', () => {
  expect(meta).toEqual({ name: manifest.name, version: manifest.version });
  expect(plugin).toMatchObject({ meta });
});

test('every rule documents itself and links to its section of the docs page', () => {
  expect(Object.keys(rules).toSorted()).toEqual(Object.keys(STORYBOOK_RULES).toSorted());
  // index.d.ts gives users ESLint's looser rule type; the rules are ours
  for (const [name, rule] of Object.entries(rules as unknown as Record<string, Rule>)) {
    expect(rule.meta.docs.url).toEndWith(`eslint-plugin.md#${name}`);
    expect(rule.meta.docs.description.length).toBeGreaterThan(0);
    expect(Object.keys(rule.meta.messages).length).toBeGreaterThan(0);
  }
});

describe('flat configs', () => {
  for (const name of NAMES) {
    test(`flat/${name} turns on the same rules as eslint-plugin-storybook`, () => {
      const blocks = configs[`flat/${name}`] as FlatConfig[];
      expect(blocks[0]?.plugins?.['web-catalog']).toBe(plugin);
      const on = blocks
        .flatMap((b) => Object.entries(b.rules ?? {}))
        .filter(([rule, level]) => rule.startsWith('web-catalog/') && level !== 'off')
        .map(([rule]) => rule.replace('web-catalog/', ''));
      const expected = Object.entries(STORYBOOK_RULES).flatMap(([rule, inConfigs]) =>
        inConfigs.includes(name) ? [rule] : [],
      );
      expect([...new Set(on)].toSorted()).toEqual(expected.toSorted());
      const base = name === 'csf-strict' ? 'csf' : name;
      expect(blocks.map((b) => b.name)).toEqual([
        `web-catalog:${base}:setup`,
        `web-catalog:${base}:stories-rules`,
        `web-catalog:${base}:main-rules`,
        ...(name === 'csf-strict' ? ['web-catalog:csf-strict:rules'] : []),
      ]);
    });
  }
});

describe('.eslintrc configs', () => {
  type Legacy = {
    plugins?: string[];
    extends?: string[];
    overrides: { files: string[]; rules: Record<string, string> }[];
  };
  for (const name of NAMES) {
    test(`${name} lists the plugin or extends a config that does`, () => {
      const config = configs[name] as Legacy;
      const base =
        config.extends?.[0] === 'plugin:web-catalog/csf' ? (configs.csf as Legacy) : config;
      expect(base.plugins).toEqual(['web-catalog']);
      expect(config.overrides[0]?.files).toContain('**/*.stories.@(ts|tsx|js|jsx|mjs|cjs)');
    });
  }
});
