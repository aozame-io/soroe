/**
 * What is rolled, without how it looks: reads `2d6 + 3`, and rolls it. Each side is as likely as any
 * other: the numbers come from the browser's source for keys, not from `Math.random`.
 */

/** The dice there are. 100 is two ten-sided ones, for the tens and the ones. */
export const DIE_SIDES = [4, 6, 8, 10, 12, 20, 100] as const;
export type DieSides = (typeof DIE_SIDES)[number];

/** What `2d6 + 3` says: two dice of six sides, and 3 more. */
export type DiceSet = { dice: DieSides[]; modifier: number };

/** What came up. Plain data, so a server can send it. */
export type DiceRoll = {
  dice: { sides: DieSides; value: number }[];
  /** What is added to the dice, or taken away when it is less than 0. */
  modifier: number;
  total: number;
};

/** More do not fit on a tray in a size that can be read. */
const MOST_DICE = 20;

const DICE = /^(\d{0,2})d(\d{1,3}|%)$/u;
const NUMBER = /^\d{1,6}$/u;

const isSides = (sides: number): sides is DieSides => DIE_SIDES.some((one) => one === sides);

/**
 * Reads dice as players write them: `d20`, `2d6 + 3`, `1d8+1d4-1`, `d%` for a hundred. Undefined when
 * it is not that, when there is no such die, and for more than 20 dice.
 */
export function parseDice(text: string): DiceSet | undefined {
  // Full-width letters and digits too, as a Japanese keyboard types them
  const plain = text.normalize('NFKC').replaceAll('−', '-').toLowerCase();
  const set: DiceSet = { dice: [], modifier: 0 };
  // oxlint-disable-next-line no-restricted-syntax -- stops at the first part that is no dice
  for (const [i, part] of plain.split(/(?=[+-])/u).entries()) {
    const sign = /^[+-]/u.exec(part)?.[0];
    if (i > 0 && sign === undefined) return undefined;
    const term = (sign === undefined ? part : part.slice(1)).trim();
    const [, count, sides] = DICE.exec(term) ?? [];
    if (sides !== undefined) {
      const many = count === '' ? 1 : Number(count);
      const each = sides === '%' ? 100 : Number(sides);
      if (sign === '-' || many === 0 || !isSides(each)) return undefined;
      if (set.dice.length + many > MOST_DICE) return undefined;
      set.dice.push(...Array.from({ length: many }, () => each));
    } else if (NUMBER.test(term)) set.modifier += sign === '-' ? -Number(term) : Number(term);
    else return undefined;
  }
  return set.dice.length === 0 ? undefined : set;
}

const RANGE = 2 ** 32;

/** A side from 1 on, each as likely. */
function pick(sides: number): number {
  // The last numbers would make the first sides a little more likely: they are drawn again
  const fair = RANGE - (RANGE % sides);
  const drawn = new Uint32Array(1);
  // oxlint-disable-next-line no-restricted-syntax -- draws again until the number is a fair one
  do crypto.getRandomValues(drawn);
  while ((drawn[0] ?? 0) >= fair);
  return ((drawn[0] ?? 0) % sides) + 1;
}

/** Rolls `2d6 + 3`, on a server too. Throws where `parseDice` gives undefined. */
export function rollDice(text: string): DiceRoll {
  const set = parseDice(text);
  if (set === undefined) throw new Error(`rollDice: cannot read "${text}"`);
  const dice = set.dice.map((sides) => ({ sides, value: pick(sides) }));
  const { modifier } = set;
  return { dice, modifier, total: dice.reduce((sum, { value }) => sum + value, modifier) };
}

const signed = (n: number): string => (n < 0 ? ` − ${String(-n)}` : ` + ${String(n)}`);

/** `2d6 + 1d4 + 3`, the same dice next to each other as one. */
export function writeDice({ dice, modifier }: DiceSet): string {
  const terms: { sides: DieSides; count: number }[] = [];
  dice.forEach((sides) => {
    const last = terms.at(-1);
    if (last?.sides === sides) last.count += 1;
    else terms.push({ sides, count: 1 });
  });
  const written = terms.map(({ sides, count }) => `${String(count)}d${String(sides)}`).join(' + ');
  return modifier === 0 ? written : written + signed(modifier);
}

/** `4 + 5 + 3 = `, what goes in front of the total. Nothing for a die alone. */
export function writeSum({ dice, modifier }: DiceRoll): string {
  if (dice.length === 1 && modifier === 0) return '';
  const values = dice.map(({ value }) => String(value)).join(' + ');
  return `${values}${modifier === 0 ? '' : signed(modifier)} = `;
}
