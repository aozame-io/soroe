/**
 * Dice of Soroe UI (packages/ui/jsx/lib/dice*.ts): what is written is what is rolled, and what is
 * rolled is what lies on the tray.
 *
 *   parseDice('2D6+ 3')               → two dice of 6 sides, and 3
 *   rollDice('2d6 + 3')               → two values from 1 to 6, their sum and 3
 *   a die of 20 sides that shows 7    → its highest face, level with the table, has the 7 on it
 *
 * Not covered: whether each side is as likely (tests/ui/cards/uiDice.test.ts has the drawn numbers).
 */
import { expect } from 'bun:test';

import { array, constantFrom, double, integer, record, type Arbitrary } from 'fast-check';

import {
  DIE_SIDES,
  parseDice,
  rollDice,
  writeDice,
  type DieSides,
} from '../../../packages/ui/jsx/lib/dice';
import {
  diceSolid,
  turn,
  type SolidSides,
  type Vec,
} from '../../../packages/ui/jsx/lib/diceSolids';
import { dieAt, trayFor } from '../../../packages/ui/jsx/lib/diceThrow';
import { oracle } from '../oracle';

type Written = { terms: { count: number; sides: DieSides }[]; modifier: number; space: string };

const written: Arbitrary<Written> = record({
  // At most 4 times 5 dice: 20 are the most there can be
  terms: array(record({ count: integer({ min: 1, max: 5 }), sides: constantFrom(...DIE_SIDES) }), {
    minLength: 1,
    maxLength: 4,
  }),
  modifier: integer({ min: -999_999, max: 999_999 }),
  space: constantFrom('', ' ', '  ', '\u3000'),
});

oracle<Written>({
  law: 'for every set of dice, the text a player writes for it is read as that set, its written form is read as the same, and a roll has a value of each die and their sum',
  authority: 'docs/ui/components/dice.md ("Which dice", "Without the tray")',
  inputs: written,
  edges: [
    { terms: [{ count: 1, sides: 100 }], modifier: 0, space: '' },
    { terms: Array.from({ length: 4 }, () => ({ count: 5, sides: 20 })), modifier: -1, space: '' },
    { terms: [{ count: 1, sides: 4 }], modifier: 999_999, space: '\u3000' },
  ],
  check: async ({ terms, modifier, space }) => {
    const sign = modifier < 0 ? '-' : '+';
    const text = [
      terms
        .map(({ count, sides }) => `${String(count)}D${String(sides)}`)
        .join(`${space}+${space}`),
      ...(modifier === 0 ? [] : [sign, String(Math.abs(modifier))]),
    ].join(space);
    const dice = terms.flatMap(({ count, sides }) => Array.from({ length: count }, () => sides));
    expect(parseDice(text)).toEqual({ dice, modifier });
    expect(parseDice(writeDice({ dice, modifier }))).toEqual({ dice, modifier });
    const roll = rollDice(text);
    expect(roll.dice.map(({ sides }) => sides)).toEqual(dice);
    let sum = modifier;
    roll.dice.forEach(({ sides, value }) => {
      expect(Number.isInteger(value) && value >= 1 && value <= sides).toBe(true);
      sum += value;
    });
    expect(roll.total).toBe(sum);
  },
});

type Lying = { sides: SolidSides; part: number; way: number; askew: number; late: number };

oracle<Lying>({
  law: 'for every die, value and throw, the die comes to rest flat on the table with the rolled value up, wherever it came from',
  authority:
    'docs/ui/components/dice.md (first lines, "Without the tray") and ("Which dice") for 4 sides',
  inputs: record({
    sides: constantFrom<SolidSides>(4, 6, 8, 10, 12, 20),
    part: double({ min: 0, max: 0.999, noNaN: true }),
    way: double({ min: -7, max: 7, noNaN: true }),
    askew: double({ min: -0.3, max: 0.3, noNaN: true }),
    late: integer({ min: 0, max: 10_000 }),
  }),
  edges: ([4, 6, 8, 10, 12, 20] as const).flatMap((sides) => [
    { sides, part: 0, way: 0, askew: 0, late: 0 },
    { sides, part: 0.999, way: Math.PI / 2, askew: 0.3, late: 0 },
  ]),
  check: async ({ sides, part, way, askew, late }) => {
    const value = Math.floor(part * sides) + 1;
    const solid = diceSolid(sides);
    const rest = solid.resting[value - 1];
    if (rest === undefined) throw new Error('no such side');
    const height = (v: Vec): number => turn(rest, v)[2];
    const heights = solid.corners.map(height);
    const lowest = Math.min(...heights);
    // Flat: a whole face is on the table, which takes three corners or more
    expect(heights.filter((h) => h - lowest < 0.001).length).toBeGreaterThanOrEqual(3);
    if (sides === 4) {
      // The value stands at the upper point, on each of the three faces that meet there
      const top = Math.max(...heights);
      const beside = solid.faces.flatMap((face) =>
        face.labels
          .filter(({ x, y }) => {
            const h = height(face.center) + height(face.right) * x + height(face.down) * y;
            return h > (top + lowest) / 2;
          })
          .map((label) => label.value),
      );
      expect(beside).toEqual([value, value, value]);
    } else {
      const highest = solid.faces.toSorted((a, b) => height(b.center) - height(a.center))[0];
      expect(highest?.labels.map((label) => label.value)).toEqual([value]);
      expect(height(highest?.normal ?? [0, 0, 0])).toBeCloseTo(1, 6);
    }
    // The way it came from is not seen any more once it lies
    const tray = trayFor(1);
    const place = { x: 200, y: 92 };
    const lying = dieAt({ sides, value }, place, { way, askew, time: 1200 }, 1200 + late, tray);
    const never = dieAt({ sides, value }, place, { way: 0, askew, time: 0 }, 0, tray);
    expect(lying).toEqual(never);
  },
});
