/** The grays of scripts/vendor/palette.css are darker than Najimu's, so its tests of the contrast do not cover them. */
import { expect, test } from 'bun:test';

import { type Theme, resolveToken, tokensOf } from '../readTokens';

type Rgb = readonly number[];

const HEX = /^#(?:\w{3}|\w{6})$/u;

function rgb(theme: Theme, name: string): Rgb {
  const value = resolveToken(tokensOf(theme), name);
  if (!HEX.test(value)) throw new Error(`${name} is not a plain color: ${value}`);
  const hex = value.length === 4 ? value.replaceAll(/\w/gu, '$&$&') : value;
  return [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255);
}

const luminance = (color: Rgb): number =>
  color
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((sum, v, i) => sum + v * ([0.2126, 0.7152, 0.0722][i] ?? 0), 0);

function contrast(a: Rgb, b: Rgb): number {
  const [low = 0, high = 0] = [luminance(a), luminance(b)].toSorted((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

/** `share` of a color over another one, as `color-mix` with `transparent` shows it */
const over = (top: Rgb, below: Rgb, share: number): Rgb =>
  top.map((v, i) => v * share + (below[i] ?? 0) * (1 - share));

const GROUNDS = ['--soroe-bg', '--soroe-bar-bg', '--soroe-surface', '--soroe-surface-hover'];
const READ = [
  '--soroe-text',
  '--soroe-text-muted',
  '--soroe-danger',
  '--soroe-success',
  '--soroe-warning',
  '--soroe-code-comment',
  '--soroe-code-string',
  '--soroe-code-keyword',
  '--soroe-code-number',
  '--soroe-code-tag',
  '--soroe-code-attr',
];

const lowest = (names: string[], grounds: Rgb[]): [string, number][] =>
  names.map((name) => [
    name,
    Math.min(...grounds.map((ground) => contrast(rgb('light', name), ground))),
  ]);
const below = (min: number, found: [string, number][]): [string, number][] =>
  found.filter(([, ratio]) => ratio < min);

const grounds = GROUNDS.map((name) => rgb('light', name));

test('text is read on every gray of the light screens (7:1)', () => {
  expect(below(7, lowest(READ, grounds))).toEqual([]);
});

test('the accent is read on them too, and on its own soft shade (4.5:1)', () => {
  const accent = rgb('light', '--soroe-accent');
  const soft = grounds.slice(0, 3).map((ground) => over(accent, ground, 0.08));
  expect(below(4.5, lowest(['--soroe-accent'], [...grounds, ...soft]))).toEqual([]);
});

test('the edges of fields and switches are seen on them (3:1)', () => {
  const edges = ['--soroe-input-border', '--soroe-switch-off'];
  expect(below(3, lowest(edges, grounds))).toEqual([]);
});

test('behind the components it is gray too, but lighter than the screen around them', () => {
  const [screen, canvas, white] = ['--soroe-bg', '--soroe-preview-bg', '--soroe-surface'].map(
    (name) => luminance(rgb('light', name)),
  );
  expect([white, canvas, screen].toSorted((a = 0, b = 0) => b - a)).toEqual([
    white,
    canvas,
    screen,
  ]);
  expect(new Set([white, canvas, screen]).size).toBe(3);
  expect(rgb('dark', '--soroe-preview-bg')).toEqual(rgb('light', '--soroe-preview-bg'));
});

test('white, where the user chose it, is as Najimu has it', () => {
  const white = tokensOf('white');
  expect(resolveToken(white, '--soroe-bg')).toBe('#f6f7f9');
  expect(
    ['--soroe-preview-bg', '--soroe-panel-bg', '--soroe-story-bg', '--soroe-bar-bg'].map((name) =>
      resolveToken(white, name),
    ),
  ).toEqual(['#fff', '#fff', '#fff', '#fff']);
});

test('the dark screens keep the colors of Najimu', () => {
  const dark = tokensOf('dark');
  expect(resolveToken(dark, '--soroe-bg')).toBe('#15171b');
  expect(resolveToken(dark, '--soroe-panel-bg')).toBe(resolveToken(dark, '--soroe-surface'));
  expect(resolveToken(dark, '--soroe-bar-bg')).toBe(resolveToken(dark, '--soroe-surface'));
});
