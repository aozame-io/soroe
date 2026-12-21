import { describe, expect, test } from 'bun:test';

import { autoTitle, isExportStory, sanitize, storyNameFromExport, toId } from '../src/csf';

describe('csf', () => {
  test('sanitize / toId match Storybook ids', () => {
    expect(sanitize('Components/Button')).toBe('components-button');
    expect(toId('Components/Forms/TextField', storyNameFromExport('WithError'))).toBe(
      'components-forms-textfield--with-error',
    );
    expect(toId('Example/Button', 'Primary')).toBe('example-button--primary');
  });

  test('storyNameFromExport', () => {
    expect(storyNameFromExport('Primary')).toBe('Primary');
    expect(storyNameFromExport('WithIcon')).toBe('With Icon');
    expect(storyNameFromExport('withLongName')).toBe('With Long Name');
    expect(storyNameFromExport('ABCTest')).toBe('ABC Test');
    expect(storyNameFromExport('snake_case_story')).toBe('Snake Case Story');
    expect(storyNameFromExport('HTMLParser')).toBe('HTML Parser');
  });

  test('numbers split like Storybook (lodash startCase)', () => {
    expect(toId('MaskedDateInput', storyNameFromExport('Format12H'))).toBe(
      'maskeddateinput--format-12-h',
    );
    expect(toId('ModalBase', storyNameFromExport('Usage2'))).toBe('modalbase--usage-2');
    expect(toId('MantineProvider', storyNameFromExport('V8CssVariablesResolver'))).toBe(
      'mantineprovider--v-8-css-variables-resolver',
    );
  });

  test('isExportStory', () => {
    expect(isExportStory('default')).toBe(false);
    expect(isExportStory('__namedExportsOrder')).toBe(false);
    expect(isExportStory('Primary')).toBe(true);
    expect(isExportStory('helper', { excludeStories: ['helper'] })).toBe(false);
    expect(isExportStory('Primary', { includeStories: /^P/u })).toBe(true);
    expect(isExportStory('Secondary', { includeStories: /^P/u })).toBe(false);
  });

  test('autoTitle', () => {
    expect(autoTitle('src/components/Button/Button.stories.tsx')).toBe('Components/Button');
    expect(autoTitle('./src/forms/input.stories.ts')).toBe('Forms/Input');
    expect(autoTitle('stories/Intro.stories.js', '')).toBe('Stories/Intro');
  });
});
