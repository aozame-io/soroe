/** The sizes of the Rendering menu's zoom and text size rows (docs/essentials/toolbars-and-globals). */
import { expect, test } from 'bun:test';

import { textOptions, textSizeOf, zoomOptions } from '../../../src/ui/addons/devtools/sizeSteps';

type Row =
  | readonly [unknown, string]
  | { label: string; options: readonly (readonly [unknown, string])[] };
const single = (rows: readonly Row[]): (readonly [unknown, string])[] =>
  rows.filter((row): row is readonly [unknown, string] => !('label' in row));
const group = (rows: readonly Row[], label: string): readonly (readonly [unknown, string])[] => {
  const found = rows.find((row) => 'label' in row && row.label.startsWith(label));
  if (found === undefined || !('label' in found)) throw new Error(`no group ${label}`);
  return found.options;
};

test('the text size row takes one of the two ways to enlarge text, text zoom first', () => {
  expect(textSizeOf({})).toBeUndefined();
  expect(textSizeOf({ browserZoom: 2 })).toBeUndefined();
  expect(textSizeOf({ textScale: 1.25 })).toEqual({ textScale: 1.25 });
  expect(textSizeOf({ textZoom: 1.3 })).toEqual({ textZoom: 1.3 });
  expect(textSizeOf({ textScale: 1.25, textZoom: 1.3, browserZoom: 2 })).toEqual({ textZoom: 1.3 });
});

test('zoom: 100% first, then the steps of each browser', () => {
  const rows = zoomOptions({});
  expect(single(rows)).toEqual([[null, '100%']]);
  expect(rows[0]).toEqual([null, '100%']);
  expect(group(rows, 'Chrome').slice(0, 3)).toEqual([
    [0.25, '25%'],
    [0.33, '33%'],
    [0.5, '50%'],
  ]);
  expect(group(rows, 'Firefox').at(-1)).toEqual([5, '500%']);
  expect(group(rows, 'Safari').map(([, title]) => title)).toContain('115%');
  expect(group(rows, 'Android Chrome').map(([value]) => value)).toEqual([
    0.85, 1.15, 1.3, 1.5, 1.8, 2,
  ]);
});

test('a zoom that no browser offers (from a link or a story) is listed after 100%', () => {
  // 150% is a step of Chrome, in a group: nothing is added
  expect(single(zoomOptions({ browserZoom: 1.5 }))).toEqual([[null, '100%']]);
  const rows = zoomOptions({ browserZoom: 1.37 });
  expect(single(rows)).toEqual([
    [null, '100%'],
    [1.37, '137%'],
  ]);
  expect(rows[1]).toEqual([1.37, '137%']);
});

test('text size: each setting in its own unit, as a share of its default', () => {
  const rows = textOptions({});
  expect(single(rows)).toEqual([[null, '100%']]);
  expect(group(rows, 'Chrome, Edge')).toEqual([
    [{ textScale: 0.5625 }, '56% (9px)'],
    [{ textScale: 0.75 }, '75% (12px)'],
    [{ textScale: 1.25 }, '125% (20px)'],
    [{ textScale: 1.5 }, '150% (24px)'],
  ]);
  expect(group(rows, 'iPhone, iPad')[0]).toEqual([{ textScale: 0.8235 }, '82% (14pt)']);
  expect(group(rows, 'iPhone, iPad').at(-1)).toEqual([{ textScale: 3.1176 }, '312% (53pt)']);
  expect(group(rows, 'Android Firefox')[2]).toEqual([{ textZoom: 1.3 }, '130%']);
});

test('a text size that no device offers is listed after 100%, by the way it enlarges', () => {
  expect(single(textOptions({ textScale: 1.25 }))).toEqual([[null, '100%']]);
  expect(single(textOptions({ textZoom: 1.3 }))).toEqual([[null, '100%']]);
  // 130% is a step of Android's text zoom, not of a font size
  expect(single(textOptions({ textScale: 1.3 }))).toEqual([
    [null, '100%'],
    [{ textScale: 1.3 }, '130%'],
  ]);
  expect(single(textOptions({ textZoom: 1.4, textScale: 2 }))).toEqual([
    [null, '100%'],
    [{ textZoom: 1.4 }, '140%'],
  ]);
  expect(single(textOptions({ textScale: 2 }))).toEqual([
    [null, '100%'],
    [{ textScale: 2 }, '200%'],
  ]);
});
