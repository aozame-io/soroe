import { describe, expect, test } from 'bun:test';

import { titleFor, toTitleSpec } from '../../src/compile/indexer/storiesSpec';
import {
  autoTitle,
  inNamedOrder,
  isExportStory,
  sanitize,
  storyNameFromExport,
  toId,
} from '../../src/shared/csf/csf';
import { storiesOf } from '../../src/story/run/compose';

describe('csf', () => {
  // Expected values were produced by Storybook 11.0.7's own `storyNameFromExport` / `toId`.
  // [export name, story name, id under kind `Comp`]
  const exportCases: [string, string, string][] = [
    ['Primary', 'Primary', 'comp--primary'],
    ['WithIcon', 'With Icon', 'comp--with-icon'],
    ['withLongName', 'With Long Name', 'comp--with-long-name'],
    ['ABCTest', 'ABC Test', 'comp--abc-test'],
    ['HTMLParser', 'HTML Parser', 'comp--html-parser'],
    ['snake_case_story', 'Snake Case Story', 'comp--snake-case-story'],
    ['__a', 'A', 'comp--a'],
    ['_', '', 'comp'],
    // digits
    ['Format12H', 'Format 12 H', 'comp--format-12-h'],
    ['Usage2', 'Usage 2', 'comp--usage-2'],
    ['V8CssVariablesResolver', 'V 8 Css Variables Resolver', 'comp--v-8-css-variables-resolver'],
    ['HTML5Video', 'HTML 5 Video', 'comp--html-5-video'],
    ['IOS15Fix', 'IOS 15 Fix', 'comp--ios-15-fix'],
    ['a1b2', 'A 1 B 2', 'comp--a-1-b-2'],
    ['Ab1C', 'Ab 1 C', 'comp--ab-1-c'],
    // `$` stays in the name but not in the id
    ['$Primary', '$ Primary', 'comp--primary'],
    ['Primary$', 'Primary$', 'comp--primary'],
    ['with$sign', 'With$sign', 'comp--with-sign'],
    // non-ASCII letters are kept as they are
    ['通常', '通常', 'comp--通常'],
    ['ボタン大', 'ボタン大', 'comp--ボタン大'],
    ['Primaryボタン', 'Primaryボタン', 'comp--primaryボタン'],
    ['日本語2', '日本語2', 'comp--日本語2'],
    ['Größe', 'Größe', 'comp--größe'],
    ['ÉtatInitial', 'État Initial', 'comp--état-initial'],
    ['ſtate', 'ſtate', 'comp--ſtate'],
  ];

  test.each(exportCases)('export %p -> name %p, id %p (same as Storybook)', (key, name, id) => {
    expect(storyNameFromExport(key)).toBe(name);
    expect(toId('Comp', storyNameFromExport(key))).toBe(id);
  });

  test.each([
    ['Components/Button', 'components-button'],
    ['  Padded  ', 'padded'],
    ['A  -- B', 'a-b'],
    ['--(a)--', 'a'],
    ['---', ''],
    ['a—b–c', 'a-b-c'],
    ['foo.bar(baz)', 'foo-bar-baz'],
    ['日本語/ボタン', '日本語-ボタン'],
    ['Ünïcode Title', 'ünïcode-title'],
    // Storybook only replaces the plain space, not tabs or other whitespace
    ['a\tb', 'a\tb'],
  ])('sanitize(%p) -> %p', (input, expected) => {
    expect(sanitize(input)).toBe(expected);
  });

  test('toId', () => {
    expect(toId('Example/Button', 'Primary')).toBe('example-button--primary');
    expect(toId('Components/Forms/TextField', storyNameFromExport('WithError'))).toBe(
      'components-forms-textfield--with-error',
    );
    expect(toId('Example/Button', '')).toBe('example-button');
    expect(toId('Example/Button')).toBe('example-button');
    expect(() => toId('Comp', '$')).toThrow(
      "Invalid name '$', must include alphanumeric characters",
    );
    expect(() => toId('!!', 'Primary')).toThrow(
      "Invalid kind '!!', must include alphanumeric characters",
    );
  });

  test('__namedExportsOrder: listed stories in that order, the others after them', () => {
    expect(inNamedOrder(['A', 'B', 'C', 'D'], ['C', 'A'])).toEqual(['C', 'A', 'B', 'D']);
    expect(inNamedOrder(['A', 'B'], undefined)).toEqual(['A', 'B']);
    expect(storiesOf({ default: {}, A: {}, B: {}, __namedExportsOrder: ['B', 'A'] })).toEqual([
      'B',
      'A',
    ]);
  });

  test('isExportStory', () => {
    expect(isExportStory('default')).toBe(false);
    expect(isExportStory('__namedExportsOrder')).toBe(false);
    expect(isExportStory('Primary')).toBe(true);
    expect(isExportStory('helper', { excludeStories: ['helper'] })).toBe(false);
    expect(isExportStory('Primary', { includeStories: /^P/u })).toBe(true);
    expect(isExportStory('Secondary', { includeStories: /^P/u })).toBe(false);
    // A `g` filter answers the same every time (it remembers where its last match ended).
    const global = /^P/gu;
    const again = ['Primary', 'Primary', 'Primary'].map((key) =>
      isExportStory(key, { includeStories: global }),
    );
    expect(again).toEqual([true, true, true]);
    // Two underscores are only a name, as in Storybook
    expect(isExportStory('__Draft')).toBe(true);
  });

  test('autoTitle keeps the case and dedupes like Storybook', () => {
    expect(autoTitle('src/components/Button/Button.stories.tsx', 'src')).toBe('components/Button');
    // the folder and the file differ only in case: one segment, named after the file
    expect(autoTitle('src/components/button/Button.stories.tsx', 'src')).toBe('components/Button');
    expect(autoTitle('./src/forms/input.stories.ts', './src/')).toBe('forms/input');
    expect(autoTitle('stories/Intro.stories.js')).toBe('stories/Intro');
    expect(autoTitle('src/atoms/button/index.stories.tsx', 'src')).toBe('atoms/button');
    expect(autoTitle('src/atoms/button/stories.tsx', 'src')).toBe('atoms/button');
    expect(autoTitle('src/atoms/Button.story.jsx', 'src')).toBe('atoms/Button');
    expect(autoTitle('src/docs/Intro.mdx', 'src')).toBe('docs/Intro');
    expect(autoTitle('src/MyComponent.stories.tsx', 'src')).toBe('MyComponent');
    // titlePrefix goes in front, as Storybook's `{ directory, titlePrefix }`
    expect(autoTitle('src/Button.stories.tsx', 'src', 'Design System/')).toBe(
      'Design System/Button',
    );
    expect(autoTitle('lib/Button.stories.tsx', 'src')).toBe('lib/Button');
  });
});

describe('stories entries (titleFor)', () => {
  test('the first matching entry gives the folder to drop and the prefix', () => {
    const specs = [
      toTitleSpec({ directory: './src/lib', files: '**/*.stories.ts', titlePrefix: 'Kit' }),
      toTitleSpec('src/**/*.stories.{ts,tsx}'),
      toTitleSpec({ directory: 'packages/ui' }),
      toTitleSpec('**/*.stories.ts'),
    ];
    expect(specs[1]).toEqual({
      directory: 'src',
      glob: 'src/**/*.stories.{ts,tsx}',
      titlePrefix: '',
    });
    expect(titleFor('src/lib/components/Card.stories.ts', specs)).toBe('Kit/components/Card');
    expect(titleFor('src/routes/Page.stories.tsx', specs)).toBe('routes/Page');
    expect(titleFor('packages/ui/Button.mdx', specs)).toBe('Button');
    expect(titleFor('other/x/Y.stories.ts', specs)).toBe('other/x/Y');
    expect(titleFor('elsewhere/Z.stories.js', specs)).toBe('elsewhere/Z');
    expect(toTitleSpec({ directory: '.', files: '*.stories.ts' }).glob).toBe('*.stories.ts');
  });
});
