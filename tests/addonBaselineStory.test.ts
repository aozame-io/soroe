/** @soroe/addon-baseline: which features the elements of a story use, and which key names them (happy-dom). */
import { beforeEach, describe, expect, test } from 'bun:test';

import { checkStory } from '../packages/addon-baseline/src/checkStory';
import { createLookup } from '../packages/addon-baseline/src/lookup';
import type { BaselineManifest, Entry } from '../packages/addon-baseline/src/shared';
import { setupDom } from './dom';

setupDom('<div id="storybook-root"></div>');

const entry: Entry = [0, 0, ''];
const manifest: BaselineManifest = {
  v: 1,
  features: [['x', 'X']],
  keys: Object.fromEntries(
    [
      'html.elements.search',
      'html.elements.input.type_color',
      'html.elements.input.list',
      'html.global_attributes.popover',
      'html.global_attributes.popover.hint',
      'svg.elements.filter',
      'css.properties.zoom',
      'api.EyeDropper',
      'api.Popover',
    ].map((key) => [key, entry]),
  ),
  files: {
    'src/a.ts': [['api.EyeDropper', 'new EyeDropper()', true]],
    'src/b.ts': [['api.Popover', 'showPopover()', false]],
  },
  stories: { './A.stories.ts': ['src/a.ts', 'src/b.ts', 'src/none.ts'] },
};
const root = (): Element => {
  const el = document.querySelector('#storybook-root');
  if (el === null) throw new Error('no root');
  return el;
};
/** The uses found in a story that shows `html`, as `key: code`. */
async function usesOf(html: string): Promise<string[]> {
  root().innerHTML = html;
  const uses = await checkStory(document, './Other.stories.ts', manifest);
  return uses.map(({ key, code }) => `${key}: ${code}`);
}

beforeEach(() => {
  document.head.replaceChildren();
});

describe('elements', () => {
  test('by their name, in HTML and in SVG', async () => {
    expect(await usesOf('<search></search><p></p>')).toEqual(['html.elements.search: <search>']);
    expect(await usesOf('<svg><filter></filter></svg>')).toEqual(['svg.elements.filter: <filter>']);
    // An HTML element with the name of one in SVG is something else
    expect(await usesOf('<filter></filter>')).toEqual([]);
  });

  test('by an attribute, and by its value where the data has one, in either spelling', async () => {
    expect(await usesOf('<input list="x">')).toEqual(['html.elements.input.list: <input list>']);
    expect(await usesOf('<input type="color">')).toEqual([
      'html.elements.input.type_color: <input type="color">',
    ]);
    expect(await usesOf('<input type="text">')).toEqual([]);
    expect(await usesOf('<p popover="hint"></p>')).toEqual([
      'html.global_attributes.popover: <p popover>',
      'html.global_attributes.popover.hint: <p popover="hint">',
    ]);
  });
});

test('style sheets count for what the story shows, also inside its shadow roots', async () => {
  document.head.innerHTML = '<style>.shown { zoom: 2 } .other { zoom: 3 }</style>';
  expect(await usesOf('<p class="shown"></p>')).toEqual(['css.properties.zoom: zoom: 2']);
  expect(await usesOf('<p></p>')).toEqual([]);
});

test('scripts: those of the files the story imports, and whether the code looks first', async () => {
  root().innerHTML = '';
  const uses = await checkStory(document, './A.stories.ts', manifest);
  expect(uses.map(({ key, cover }) => [key, cover])).toEqual([
    ['api.EyeDropper', 'detected'],
    ['api.Popover', undefined],
  ]);
});

test('names shared by several keys mean the shortest; lengths are units, not functions', () => {
  const keys = [
    'css.types.image.gradient.from.oklch',
    'css.types.color.oklch',
    'css.types.length.round',
    'css.properties.width.stretch_function',
  ];
  const lookup = createLookup(Object.fromEntries(keys.map((key) => [key, entry])));
  expect(lookup.functionKey('color', 'oklch')).toBe('css.types.color.oklch');
  expect(lookup.functionKey('width', 'round')).toBeUndefined();
  expect(lookup.functionKey('width', 'stretch')).toBe('css.properties.width.stretch_function');
  expect(['dvh', 'svw', 'lvmax', 'cqi', 'rem'].map((unit) => lookup.unitKey(unit))).toEqual([
    'css.types.length.viewport_percentage_units_dynamic',
    'css.types.length.viewport_percentage_units_small',
    'css.types.length.viewport_percentage_units_large',
    'css.types.length.container_query_length_units',
    'css.types.length.rem',
  ]);
});
