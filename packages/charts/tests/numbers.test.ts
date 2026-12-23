/** What the charts work out before they draw: the axis, the values, the colors, the words, the strokes. */
import { describe, expect, test } from 'bun:test';

import {
  axisOf,
  axisWriterOf,
  colorOf,
  fromZero,
  namedEvery,
  nameOf,
  tableWordOf,
  valueOf,
  writerOf,
} from '../src/data';
import { areasOf, linesOf, runsOf } from '../src/path';
import { scaleOf } from '../src/scale';

describe('the numbers before they are drawn', () => {
  test('an axis has zero on it, unless its ends are given', () => {
    expect(scaleOf(0, 610).ticks).toEqual([0, 200, 400, 600, 800]);
    expect(scaleOf(Number.NaN, Number.POSITIVE_INFINITY).ticks).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
    expect(axisOf([fromZero([420, 380])]).ticks).toEqual([0, 100, 200, 300, 400, 500]);
    expect(axisOf([fromZero([-3200, 12_400])]).ticks).toEqual([-5000, 0, 5000, 10_000, 15_000]);
    expect(axisOf([fromZero([420, 380])], { min: 300 }).ticks).toEqual([300, 350, 400, 450]);
    expect(axisOf([fromZero([0.03, 0.08])], { max: 0.1 }).ticks).toEqual([
      0, 0.02, 0.04, 0.06, 0.08, 0.1,
    ]);
    // An end below the start is no axis: the start counts
    expect(axisOf([], { min: 10, max: 5 }).min).toBe(10);
  });

  test('only finite numbers are values, and only texts and numbers are names', () => {
    const row = { a: 1, b: '2', c: Number.NaN, d: null, e: Number.POSITIVE_INFINITY, f: true };
    expect(['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((key) => valueOf(row, key))).toEqual([
      1,
      null,
      null,
      null,
      null,
      null,
      null,
    ]);
    expect(['a', 'b', 'd', 'f', 'g'].map((key) => nameOf(row, key))).toEqual([
      '1',
      '2',
      '',
      '',
      '',
    ]);
  });

  test('a color is one of the eight by its place or its number, or the one that is given', () => {
    expect(colorOf(undefined, 0)).toBe('var(--soroe-chart-1)');
    expect(colorOf(undefined, 7)).toBe('var(--soroe-chart-8)');
    expect(colorOf(undefined, 8)).toBe('var(--soroe-chart-1)');
    expect(colorOf(3, 0)).toBe('var(--soroe-chart-3)');
    expect(colorOf('tomato', 0)).toBe('tomato');
    expect(colorOf({ light: '#111', dark: '#eee' }, 0)).toBe('light-dark(#111, #eee)');
  });

  test('numbers are written for the locale; the axis is short from ten thousand', () => {
    expect(writerOf('de-DE', undefined)(1234.5)).toBe('1.234,5');
    expect(writerOf('en-US', { style: 'percent' })(0.25)).toBe('25%');
    expect(writerOf('en-US', (value) => `${value} kg`)(3)).toBe('3 kg');
    const [small, large] = [scaleOf(0, 8000), scaleOf(-20_000, 0)];
    expect(axisWriterOf('en-US', undefined, small)(8000)).toBe('8,000');
    expect(axisWriterOf('en-US', undefined, large)(-20_000)).toBe('-20K');
    expect(axisWriterOf('en-US', { style: 'currency', currency: 'USD' }, large)(-20_000)).toBe(
      '-$20K',
    );
    expect(axisWriterOf('en-US', { notation: 'standard' }, large)(-20_000)).toBe('-20,000');
    expect(axisWriterOf('en-US', (value) => `${value}!`, large)(-20_000)).toBe('-20000!');
  });

  test('the link to the table is in the language of the locale, or in English', () => {
    expect(['en-US', 'ja-JP', 'zh-Hans-CN', 'JA', 'de-DE', ''].map(tableWordOf)).toEqual([
      'Data table',
      'データの表',
      '数据表',
      'データの表',
      'Data table',
      'Data table',
    ]);
  });

  test('with more rows than fit, every second or third name is written', () => {
    expect([0, 6, 12, 13, 30, 60].map((count) => namedEvery(count, 12))).toEqual([
      1, 1, 1, 2, 3, 5,
    ]);
  });

  test('a gap ends a stroke; a point alone is no stroke and no area', () => {
    const points = [{ x: 0, y: 10 }, { x: 50, y: 20.126 }, null, { x: 75, y: 5 }, null];
    expect(runsOf(points).map((run) => run.length)).toEqual([2, 1]);
    expect(linesOf(points)).toBe('M0 10L50 20.13M75 5');
    expect(areasOf(points, 100)).toBe('M0 100L0 10L50 20.13L50 100Z');
    expect(linesOf([])).toBe('');
  });
});
