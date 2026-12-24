/** The colors, the words, the keys and the zoom: what the map works out before it draws. */
import { describe, expect, test } from 'bun:test';

import { isArrow, neighborOf, typedOf } from '../src/keys';
import {
  colorOf,
  paintOf,
  shadeOf,
  stepAt,
  stepsOf,
  writerOf,
  type PaintProps,
} from '../src/paint';
import { namerOf, wordsOf } from '../src/words';
import { isSame, limited, middleOf, showing, zoomed } from '../src/zoom';

const base: PaintProps = {
  data: [],
  country: 'country',
  value: undefined,
  category: undefined,
  color: undefined,
  categories: undefined,
  steps: 5,
  tone: undefined,
  write: writerOf('en', undefined),
};

describe('the steps of the shading', () => {
  test('are equally wide, at round numbers, and hold every number', () => {
    expect(stepsOf([60, 18_400], 5)).toEqual([0, 5000, 10_000, 15_000, 20_000]);
    expect(stepsOf([0.1, 0.3], 2)).toEqual([0.1, 0.2, 0.3]);
    expect(stepsOf([-30, 30], 3)).toEqual([-40, -20, 0, 20, 40]);
    expect(stepsOf([7, 7], 5)).toEqual([7, 7]);
    expect(stepsOf([], 5)).toEqual([]);
    expect(stepsOf([1, 2], 0)).toEqual([1, 2]);
    // Said as they are, in any order
    expect(stepsOf([1, 2], [100, 0, 10])).toEqual([0, 10, 100]);
  });

  test('a number is in the step it reaches; the end of the last step is in it', () => {
    const bounds = [0, 10, 100, 1000];
    expect([0, 9.9, 10, 999, 1000].map((value) => stepAt(bounds, value))).toEqual([0, 0, 1, 2, 2]);
    expect(stepAt(bounds, -5)).toBe(0);
    expect(stepAt(bounds, 5000)).toBe(2);
  });

  test('go from a fifth of the color to all of it', () => {
    expect(shadeOf('red', 0, 5)).toBe('color-mix(in oklab, red 20%, var(--soroe-surface))');
    expect(shadeOf('red', 2, 5)).toBe('color-mix(in oklab, red 60%, var(--soroe-surface))');
    expect(shadeOf('red', 4, 5)).toBe('red');
    expect(shadeOf('red', 0, 1)).toBe('red');
  });
});

describe('the color of a country', () => {
  test('a color is a chart color by its number, any CSS color, or one for each theme', () => {
    expect(colorOf(undefined, 9)).toBe('var(--soroe-chart-2)');
    expect(colorOf(3, 0)).toBe('var(--soroe-chart-3)');
    expect(colorOf('tomato', 0)).toBe('tomato');
    expect(colorOf({ light: '#000', dark: '#fff' }, 0)).toBe('light-dark(#000, #fff)');
    expect(writerOf('de', { style: 'percent' })(0.5)).toMatch(/^50\s%$/u);
    expect(writerOf('de', (n) => `${n} km`)(5)).toBe('5 km');
  });

  test('comes from its number, in steps, with the steps in the legend', () => {
    const paint = paintOf({
      ...base,
      data: [
        { country: 'JP', n: 100 },
        { country: 'FR', n: 0 },
        { country: 'DE', n: 'many' },
        { n: 5 },
      ],
      value: 'n',
      steps: 2,
      tone: 'teal',
    });
    expect(paint.isSteps).toBe(true);
    expect(paint.legend).toEqual([
      { fill: 'color-mix(in oklab, teal 20%, var(--soroe-surface))', label: '0 – 50' },
      { fill: 'teal', label: '50 – 100' },
    ]);
    expect(paint.shapes.get('JP')).toMatchObject({ fill: 'teal', value: 100, valueText: '100' });
    expect(paint.shapes.get('FR')?.fill).toBe(
      'color-mix(in oklab, teal 20%, var(--soroe-surface))',
    );
    // A row without a number is on the map as a country without data, and still in the table
    expect(paint.shapes.get('DE')).toMatchObject({ fill: undefined, valueText: undefined });
    expect(paint.shapes.size).toBe(3);
    expect(paintOf(base)).toEqual({ shapes: new Map(), legend: [], isSteps: true });
  });

  test('comes from its kind, and a color said for the country wins over both', () => {
    const data = [
      { country: 'JP', plan: 'pro', n: 5 },
      { country: 'FR', plan: 'free', n: 1 },
      { country: 'DE', plan: 'other', n: 1, own: 'gold' },
      { country: 'IT', plan: 'other', n: 3, own: 99 },
      { country: 'ES', own: 4 },
      { country: 'PT', own: { light: '#111', dark: '#eee' } },
    ];
    const kinds = [
      { key: 'free', label: 'Free' },
      { key: 'pro', label: 'Pro', color: 'navy' },
    ];
    const paint = paintOf({
      ...base,
      data,
      value: 'n',
      category: 'plan',
      categories: kinds,
      color: 'own',
    });
    expect(paint.isSteps).toBe(false);
    expect(paint.legend).toEqual([
      { fill: 'var(--soroe-chart-1)', label: 'Free', kind: 0 },
      { fill: 'navy', label: 'Pro', kind: 1 },
    ]);
    expect(paint.shapes.get('JP')).toMatchObject({
      fill: 'navy',
      kind: 1,
      kindText: 'Pro',
      valueText: '5',
    });
    expect(paint.shapes.get('FR')).toMatchObject({ fill: 'var(--soroe-chart-1)', kind: 0 });
    expect(paint.shapes.get('DE')).toMatchObject({
      fill: 'gold',
      kind: undefined,
      kindText: 'other',
    });
    // A kind that is not among the kinds falls back to the number (3, in the third of the four
    // steps from 1 to 5); 99 is no chart color
    expect(paint.shapes.get('IT')?.fill).toBe(
      'color-mix(in oklab, var(--soroe-chart-1) 73%, var(--soroe-surface))',
    );
    expect(paint.shapes.get('ES')?.fill).toBe('var(--soroe-chart-4)');
    expect(paint.shapes.get('PT')?.fill).toBe('light-dark(#111, #eee)');
    // Without a list of kinds, they are those of the rows, in the order they come
    expect(paintOf({ ...base, data, category: 'plan' }).legend.map(({ label }) => label)).toEqual([
      'pro',
      'free',
      'other',
    ]);
  });
});

describe('the words', () => {
  test('are in English, Japanese and Chinese; any other language gets English', () => {
    expect(wordsOf('ja-JP').table).toBe('データの表');
    expect(wordsOf('zh-Hans').noData).toBe('无数据');
    expect(wordsOf('en-GB').zoomIn).toBe('Zoom in');
    expect(wordsOf('fr').reset).toBe('Show all');
    expect(wordsOf('').country).toBe('Country');
  });

  test('a country has the name of the language of the page, unless you give one', () => {
    const name = namerOf('ja', { TW: 'Formosa' });
    expect(name({ id: 'JP' })).toBe('日本');
    expect(name({ id: 'TW' })).toBe('Formosa');
    expect(name({ id: 'CYN', name: 'Northern Cyprus' })).toBe('Northern Cyprus');
    expect(name({ id: 'ZZZ' })).toBe('ZZZ');
    expect(namerOf('en', undefined)({ id: 'XK' })).toBe('Kosovo');
    // A locale the engine does not take: the names of the data
    expect(namerOf('not a locale', undefined)({ id: 'JP', name: 'Japan' })).toBe('Japan');
  });
});

describe('the keys', () => {
  const places = [
    { id: 'mid', x: 0, y: 0 },
    { id: 'east', x: 10, y: 1 },
    { id: 'far-east', x: 30, y: 0 },
    { id: 'north-east', x: 8, y: -7 },
    { id: 'north', x: 1, y: -10 },
    { id: 'south', x: 0, y: 12 },
  ];

  test('an arrow goes to the nearest shape that way, and what is to the side counts double', () => {
    expect(neighborOf(places, 'mid', 'ArrowRight')).toBe('east');
    expect(neighborOf(places, 'east', 'ArrowRight')).toBe('far-east');
    expect(neighborOf(places, 'far-east', 'ArrowRight')).toBeNull();
    expect(neighborOf(places, 'mid', 'ArrowUp')).toBe('north');
    expect(neighborOf(places, 'mid', 'ArrowDown')).toBe('south');
    expect(neighborOf(places, 'east', 'ArrowLeft')).toBe('mid');
    expect(neighborOf(places, 'mid', 'ArrowLeft')).toBeNull();
    expect(neighborOf(places, 'nowhere', 'ArrowLeft')).toBeNull();
    expect(neighborOf(places, 'mid', 'Enter')).toBeNull();
    expect(isArrow('ArrowUp')).toBe(true);
    expect(isArrow('a')).toBe(false);
  });

  test('a letter goes to the next name that starts with it, around the end', () => {
    const names = [
      { id: 'JP', name: 'Japan' },
      { id: 'JM', name: 'Jamaica' },
      { id: 'FR', name: 'France' },
    ];
    expect(typedOf(names, 'FR', 'j')).toBe('JP');
    expect(typedOf(names, 'JP', 'J')).toBe('JM');
    expect(typedOf(names, 'JM', 'j')).toBe('JP');
    expect(typedOf(names, null, 'jam')).toBe('JM');
    expect(typedOf(names, 'JP', 'x')).toBeNull();
  });
});

describe('the view', () => {
  const frame = { x: 0, y: 0, width: 200, height: 100 };

  test('gets closer around a place, which stays where it is', () => {
    expect(zoomed(frame, 2, [100, 50])).toEqual({ x: 50, y: 25, width: 100, height: 50 });
    expect(zoomed(frame, 2, [0, 0])).toEqual({ x: 0, y: 0, width: 100, height: 50 });
    expect(middleOf(frame)).toEqual([100, 50]);
  });

  test('stays inside the frame, in its shape, and no closer than allowed', () => {
    expect(limited({ x: -50, y: 80, width: 100, height: 50 }, frame, 8)).toEqual({
      x: 0,
      y: 50,
      width: 100,
      height: 50,
    });
    expect(limited({ x: 0, y: 0, width: 1000, height: 1 }, frame, 8)).toEqual(frame);
    expect(limited({ x: 190, y: 0, width: 1, height: 1 }, frame, 4)).toEqual({
      x: 150,
      y: 0,
      width: 50,
      height: 25,
    });
    expect(isSame(frame, { ...frame })).toBe(true);
    expect(isSame(frame, { ...frame, x: 1 })).toBe(false);
  });

  test('moves just far enough to show a place, with room to the edge', () => {
    const view = { x: 0, y: 0, width: 100, height: 50 };
    expect(showing(view, [50, 25])).toEqual(view);
    expect(showing(view, [150, 25])).toEqual({ ...view, x: 60 });
    expect(showing({ ...view, x: 100, y: 50 }, [50, 10])).toEqual({ ...view, x: 40, y: 5 });
  });
});
