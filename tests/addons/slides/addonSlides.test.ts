/** @soroe/addon-slides: which pages are decks, where they are cut, and what the keys do. */
import { describe, expect, test } from 'bun:test';

// By the package's name: what a project that uses the addon can import
import { isDeck, slidesOf } from '@soroe/addon-slides';

import { afterMove, clampSlide, fit, moveOf } from '../../../packages/addon-slides/src/slides';

const el = (tagName: string) => ({ tagName });

describe('isDeck', () => {
  test.each([
    ['./src/Talk.slides.mdx', true],
    ['./src/docs/2026.kickoff.slides.mdx', true],
    ['./src/Talk.mdx', false],
    ['./src/slides.mdx', false],
    ['./src/Talk.slides.md', false],
    ['./src/Talk.slides.mdx.ts', false],
  ])('should say whether %s is a deck', (path, deck) => {
    expect(isDeck(path)).toBe(deck);
  });
});

describe('slidesOf', () => {
  test('should cut at each line and leave the lines out', () => {
    const [h1, p, h2, ul] = [el('H1'), el('P'), el('H2'), el('UL')] as const;
    expect(slidesOf([h1, p, el('HR'), h2, ul])).toEqual([
      [h1, p],
      [h2, ul],
    ]);
  });

  test('should make no slide of a part without elements', () => {
    const p = el('P');
    expect(slidesOf([el('HR'), p, el('HR'), el('HR')])).toEqual([[p]]);
    expect(slidesOf([])).toEqual([]);
    expect(slidesOf([el('HR')])).toEqual([]);
  });

  test('should read the tag in either case (XHTML pages keep it small)', () => {
    expect(slidesOf([el('p'), el('hr'), el('p')])).toHaveLength(2);
  });
});

describe('clampSlide', () => {
  test.each([
    [0, 3, 0],
    [2, 3, 2],
    [3, 3, 2],
    [-1, 3, 0],
    [1.9, 3, 1],
    [Number.NaN, 3, 0],
    [Number.POSITIVE_INFINITY, 3, 0],
  ])('should make %d of %d slides into %d', (wanted, count, slide) => {
    expect(clampSlide(wanted, count)).toBe(slide);
  });
});

describe('moveOf', () => {
  test.each([
    ['ArrowRight', 'next'],
    ['ArrowDown', 'next'],
    ['PageDown', 'next'],
    [' ', 'next'],
    ['ArrowLeft', 'previous'],
    ['ArrowUp', 'previous'],
    ['PageUp', 'previous'],
    ['Home', 'first'],
    ['End', 'last'],
    ['f', 'fullscreen'],
    ['F', 'fullscreen'],
  ] as const)('should read %p as %s', (key, move) => {
    expect(moveOf({ key }, false)).toBe(move);
  });

  test('should go back on Shift + Space', () => {
    expect(moveOf({ key: ' ', shiftKey: true }, false)).toBe('previous');
  });

  test('should leave Space to a button that has the focus, but not the arrows', () => {
    expect(moveOf({ key: ' ' }, true)).toBeUndefined();
    expect(moveOf({ key: 'ArrowRight' }, true)).toBe('next');
  });

  test('should leave other keys and the browser shortcuts alone', () => {
    expect(moveOf({ key: 'a' }, false)).toBeUndefined();
    expect(moveOf({ key: 'Enter' }, false)).toBeUndefined();
    expect(moveOf({ key: 'ArrowLeft', altKey: true }, false)).toBeUndefined();
    expect(moveOf({ key: 'f', ctrlKey: true }, false)).toBeUndefined();
    expect(moveOf({ key: 'f', metaKey: true }, false)).toBeUndefined();
  });
});

describe('afterMove', () => {
  test('should stop at both ends', () => {
    expect(afterMove('next', 0, 3)).toBe(1);
    expect(afterMove('next', 2, 3)).toBe(2);
    expect(afterMove('previous', 1, 3)).toBe(0);
    expect(afterMove('previous', 0, 3)).toBe(0);
    expect(afterMove('first', 2, 3)).toBe(0);
    expect(afterMove('last', 0, 3)).toBe(2);
  });
});

describe('fit', () => {
  const stage = { width: 1280, height: 720 };
  test('should take the smaller of the two ratios', () => {
    expect(fit({ width: 640, height: 720 }, stage)).toBe(0.5);
    expect(fit({ width: 1280, height: 360 }, stage)).toBe(0.5);
    expect(fit({ width: 2560, height: 1440 }, stage)).toBe(2);
  });

  test('should not make the slide vanish in a room without size', () => {
    expect(fit({ width: 0, height: 0 }, stage)).toBe(1);
    expect(fit({ width: -10, height: 500 }, stage)).toBe(1);
  });
});
