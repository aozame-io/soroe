/** Dice of Soroe UI without a page: reading and rolling them, their shapes, and their places on the tray. */
import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test';

import { parseDice, rollDice } from '../../../packages/ui/jsx/lib/dice';
import { diceSolid } from '../../../packages/ui/jsx/lib/diceSolids';
import { piecesOf, throwsFor, trayFor } from '../../../packages/ui/jsx/lib/diceThrow';
import { range } from '../../range';

afterEach(() => mock.restore());

describe('parseDice', () => {
  test.each([
    ['d20', [20], 0],
    ['D%', [100], 0],
    ['2d6+3', [6, 6], 3],
    [' 1d8 + 1d4 - 1 ', [8, 4], -1],
    ['２ｄ６＋３', [6, 6], 3],
    ['1d6 − 2', [6], -2],
    ['3 + 1d6 + 4', [6], 7],
  ] as const)('reads %p', (text, dice, modifier) => {
    expect(parseDice(text)).toEqual({ dice: [...dice], modifier });
  });

  test.each(
    [
      ['', '6', 'd', '2d', '2d7', '0d6', '21d6', '19d6 + 2d6', '-1d6', '1d6 - 1d4'],
      ['1d6 +', '+', '1d6 ++ 2', '1d6 3', '2 d6', '1d6 * 2', '1d6 + 1.5', '1d6 + 1234567', 'dice'],
    ].flat(),
  )('does not read %p', (text) => {
    expect(parseDice(text)).toBeUndefined();
    expect(() => rollDice(text)).toThrow('cannot read');
  });
});

test('draws a number again that would make the first sides more likely', () => {
  // 2 ** 32 is 4 more than a multiple of 6: the last four numbers are not fair
  const drawn = [2 ** 32 - 1, 2 ** 32 - 4, 2 ** 32 - 5, 0];
  spyOn(crypto, 'getRandomValues').mockImplementation(<T extends ArrayBufferView>(into: T): T => {
    if (into instanceof Uint32Array) into[0] = drawn.shift() ?? 0;
    return into;
  });
  expect(rollDice('2d6 + 1')).toEqual({
    dice: [
      { sides: 6, value: 6 },
      { sides: 6, value: 1 },
    ],
    modifier: 1,
    total: 8,
  });
});

describe('the shapes', () => {
  test.each([
    [4, 4, 3],
    [6, 8, 4],
    [8, 6, 3],
    [10, 12, 4],
    [12, 20, 5],
    [20, 12, 3],
  ] as const)('a die of %p sides has %p corners, and %p on each face', (sides, corners, each) => {
    const solid = diceSolid(sides);
    expect(solid.faces).toHaveLength(sides);
    expect(solid.corners).toHaveLength(corners);
    solid.faces.forEach((face) => {
      expect(face.outline.split('L')).toHaveLength(each);
    });
  });

  test.each([6, 8, 10, 12, 20] as const)('sides across from each other add up on %p', (sides) => {
    const { faces } = diceSolid(sides);
    faces.forEach((face, i) => {
      const across = faces.findIndex(({ normal }) =>
        normal.every((n, axis) => Math.abs(n + (face.normal[axis] ?? 0)) < 1e-9),
      );
      expect(i + 1 + across + 1).toBe(sides + 1);
    });
  });

  test.each([
    [100, ['00', '0']],
    [7, ['00', '7']],
    [40, ['40', '0']],
    [99, ['90', '9']],
  ])('%p of a hundred is two dice', (value, names) => {
    const pieces = piecesOf([{ sides: 100, value }]);
    expect(pieces.map((piece) => piece.nameOf(piece.value))).toEqual(names);
  });

  test('as many as 40 have their own place on the tray', () => {
    range(1, 41).forEach((count) => {
      const { width, height, places } = trayFor(count);
      expect(new Set(places.map(({ x, y }) => `${String(x)} ${String(y)}`)).size).toBe(count);
      expect(places.every(({ x, y }) => x >= 50 && x <= width - 50 && y > 50 && y < height)).toBe(
        true,
      );
    });
  });

  test('a flick gives the way, and else they come from the reader', () => {
    expect(throwsFor(3, 1).every(({ way }) => Math.abs(way - 1) < 0.2)).toBe(true);
    expect(throwsFor(50).every(({ way }) => Math.sin(way) < 0)).toBe(true);
  });
});
