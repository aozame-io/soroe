/** @soroe/addon-baseline: what counts as a use of a web feature, and what a story is told about it. */
import { describe, expect, test } from 'bun:test';

import type { BaselineParameters } from '@soroe/addon-baseline';

import { checkSheet, checkStyle, restingSelector } from '../packages/addon-baseline/src/checkCss';
import { compatKeys } from '../packages/addon-baseline/src/keys';
import { createLookup } from '../packages/addon-baseline/src/lookup';
import {
  type BaselineManifest,
  type Entry,
  meets,
  report,
  settingsOf,
  type Use,
} from '../packages/addon-baseline/src/shared';

/** Made-up data, so that the tests stay true while browsers move on. */
const LIMITED: Entry = [0, 0, ''];
const NEWLY: Entry = [1, 1, '2025-06-01'];
const WIDELY: Entry = [2, 2, '2021-06-01'];
const keysOf = (entry: Entry, ...keys: string[]): Record<string, Entry> =>
  Object.fromEntries(keys.map((k) => [k, entry]));

describe('CSS', () => {
  const lookup = createLookup(
    keysOf(
      LIMITED,
      'css.properties.corner-shape',
      'css.properties.height.stretch',
      'css.properties.text-wrap.pretty',
      'css.types.color.fancy',
      'css.types.if',
      'css.types.length.container_query_length_units',
      'css.selectors.has',
      'css.at-rules.container',
      'css.at-rules.scope',
      'css.at-rules.media.device-posture',
    ),
  );
  const check = (css: string, ...present: string[]): (string | undefined)[][] =>
    checkSheet(css, (s) => present.includes(s), lookup).map((u) => [u.key, u.cover]);

  test('properties, values, functions and units of rules that match the story', () => {
    expect(check('.a { corner-shape: bevel }', '.a')).toEqual([
      ['css.properties.corner-shape', undefined],
    ]);
    expect(check('.a { corner-shape: bevel }')).toEqual([]);
    expect(check('.a { text-wrap: pretty; color: fancy(1); width: 3cqw }', '.a')).toEqual([
      ['css.properties.text-wrap.pretty', undefined],
      ['css.types.color.fancy', undefined],
      ['css.types.length.container_query_length_units', undefined],
    ]);
  });

  test('syntax the parser does not know is read by its function names', () => {
    expect(check('.a { color: if(media(width > 1px): red; else: blue) }', '.a')).toEqual([
      ['css.types.if', undefined],
    ]);
  });

  test('@supports and an earlier value of the same property cover a use', () => {
    expect(check('@supports (corner-shape: bevel) { .a { corner-shape: bevel } }', '.a')).toEqual([
      ['css.properties.corner-shape', 'supports'],
    ]);
    expect(
      check('@supports not (corner-shape: bevel) { .a { corner-shape: bevel } }', '.a'),
    ).toEqual([['css.properties.corner-shape', undefined]]);
    expect(check('.a { height: 100vh; height: stretch }', '.a')).toEqual([
      ['css.properties.height.stretch', 'fallback'],
    ]);
    // A second declaration of a property that is new itself is no fallback for it
    expect(check('.a { corner-shape: bevel; corner-shape: notch }', '.a')).toEqual([
      ['css.properties.corner-shape', undefined],
      ['css.properties.corner-shape', undefined],
    ]);
  });

  test('custom and prefixed properties, animations and fonts are left out', () => {
    expect(check('.a { --corner-shape: fancy(1); -webkit-corner-shape: bevel }', '.a')).toEqual([]);
    expect(check('@keyframes x { to { corner-shape: bevel } }', 'to', '.a')).toEqual([]);
  });

  test('states and pseudo-elements count for the element they belong to', () => {
    expect(restingSelector('.a:hover::before')).toBe('.a');
    expect(restingSelector('.a > :focus-visible')).toBe('.a >*');
    expect(restingSelector(':disabled')).toBe('*');
    expect(check('.a:hover { corner-shape: bevel }', '.a')).toHaveLength(1);
  });

  test('selectors and at-rules around a rule', () => {
    expect(check('.a:has(b) { color: red }', '.a:has(b)')).toEqual([
      ['css.selectors.has', undefined],
    ]);
    expect(
      check(
        '@container (width > 1px) { @media (device-posture: folded) { .a { color: red } } }',
        '.a',
      ),
    ).toEqual([
      ['css.at-rules.container', undefined],
      ['css.at-rules.media.device-posture', undefined],
    ]);
  });

  test('nested rules and @scope match with their parents', () => {
    expect(check('.a { & .b { corner-shape: bevel } }', ':is(.a) .b')).toHaveLength(1);
    expect(check('.a { .b { corner-shape: bevel } }', ':is(.a) .b')).toHaveLength(1);
    const several = `.a { .b::before { content: "}" } .c { corner-shape: bevel } color: fancy(1);
      > i, > b { text-wrap: pretty } @media (width > 1px) { .d { width: 1cqw } } }`;
    expect(check(several, '.a', ':is(.a) .c', ':is(.a) >b', ':is(.a) .d')).toEqual([
      ['css.properties.corner-shape', undefined],
      ['css.properties.text-wrap.pretty', undefined],
      ['css.types.length.container_query_length_units', undefined],
      ['css.types.color.fancy', undefined],
    ]);
    expect(check('@scope (.a) { .b { corner-shape: bevel } }', ':is(.a) .b')).toHaveLength(2);
    expect(check('@scope (.a) { :scope { corner-shape: bevel } }', ':is(.a)')).toHaveLength(2);
  });

  test('style attributes', () => {
    expect(checkStyle('corner-shape: bevel', 'p[style]', lookup)).toEqual([
      {
        kind: 'css',
        key: 'css.properties.corner-shape',
        code: 'corner-shape: bevel',
        cover: undefined,
        selector: 'p[style]',
      },
    ]);
  });
});

describe('the report', () => {
  const manifest: BaselineManifest = {
    v: 1,
    features: [
      ['corners', 'Corners'],
      ['sizing', 'Sizing'],
      ['grid', 'Grid'],
    ],
    keys: { limited: LIMITED, newly: NEWLY, widely: WIDELY },
    files: {},
    stories: {},
  };
  const use = (key: string, more: Partial<Use> = {}): Use => ({
    kind: 'css',
    key,
    code: key,
    ...more,
  });
  const of = (uses: Use[], baseline: Record<string, unknown> = {}) =>
    report('a--b', manifest, uses, settingsOf({ baseline }));
  const ids = (features: { id: string }[]): string[] => features.map((f) => f.id);

  test('targets', () => {
    expect([LIMITED, NEWLY, WIDELY].map((e) => meets(e, 'widely'))).toEqual([false, false, true]);
    expect([LIMITED, NEWLY, WIDELY].map((e) => meets(e, 'newly'))).toEqual([false, true, true]);
    expect([LIMITED, NEWLY, WIDELY].map((e) => meets(e, 2024))).toEqual([false, false, true]);
    expect([LIMITED, NEWLY, WIDELY].map((e) => meets(e, 2025))).toEqual([false, true, true]);
  });

  test('limited features come first; ignored and good enough ones are left out', () => {
    const uses = [use('newly'), use('widely'), use('limited'), use('limited')];
    const all = of(uses);
    expect(ids(all.outside)).toEqual(['corners', 'sizing']);
    expect(all.outside[0]?.uses).toHaveLength(1);
    expect(ids(of(uses, { ignore: ['corners'] }).outside)).toEqual(['sizing']);
    expect(ids(of(uses, { target: 'newly' }).outside)).toEqual(['corners']);
  });

  test('a feature is covered only when every use of it is', () => {
    const covered = use('limited', { cover: 'supports' });
    expect(ids(of([covered]).covered)).toEqual(['corners']);
    const mixed = of([covered, use('limited')]);
    expect([ids(mixed.covered), ids(mixed.outside)]).toEqual([[], ['corners']]);
  });

  test('JavaScript is listed apart, without what the file asks for first', () => {
    const { outside, scripts } = of([
      use('limited', { kind: 'js', file: 'a.ts' }),
      use('newly', { kind: 'js', file: 'a.ts', cover: 'detected' }),
    ]);
    expect([ids(outside), ids(scripts)]).toEqual([[], ['corners']]);
  });

  test('settings', () => {
    expect(settingsOf({})).toEqual({ target: 'widely', test: 'todo', ignore: [] });
    const given: BaselineParameters = { target: 2024, test: 'error', ignore: ['grid'] };
    expect(settingsOf({ baseline: given })).toEqual({
      target: 2024,
      test: 'error',
      ignore: ['grid'],
    });
    expect(settingsOf({ baseline: { ...given, disable: true } }).test).toBe('off');
    expect(settingsOf({ baseline: { target: 'junk', test: 'junk', ignore: [1, 'a'] } })).toEqual({
      target: 'widely',
      test: 'todo',
      ignore: ['a'],
    });
  });
});

test('of web-features, moved features, old ones and cursor values are left out', () => {
  const support = (baseline: unknown, date: string) => ({ baseline, baseline_low_date: date });
  const { features, keys } = compatKeys({
    moved: { kind: 'moved' },
    old: { kind: 'feature', status: { by_compat_key: { 'css.a': support('high', '2015-07-29') } } },
    fresh: {
      kind: 'feature',
      name: 'Fresh',
      status: {
        by_compat_key: {
          'css.b': support('low', '≤2025-01-01'),
          'css.c': { baseline: false },
          'css.properties.cursor.grab': { baseline: false },
        },
      },
    },
  });
  expect(features).toEqual([['fresh', 'Fresh']]);
  expect(keys).toEqual({ 'css.b': [1, 0, '2025-01-01'], 'css.c': [0, 0, ''] });
});
