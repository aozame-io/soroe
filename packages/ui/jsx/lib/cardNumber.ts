/** How the number of a payment card is written on it. */

/** What stands for a digit that is not there, or not shown. */
export const HIDDEN = '•';

/** The digits of American Express are in groups of 4, 6 and 5, all others in fours. */
const groupsFor = (digits: string): number[] =>
  /^3[47]/u.test(digits) ? [4, 6, 5] : [4, 4, 4, 4, ...(digits.length > 16 ? [3] : [])];

/**
 * The groups as they are on the card, with dots for what is not typed yet. Of `last4` only these are
 * known.
 */
export function cardGroups(number: string | undefined, last4?: string): string[] {
  const digits = (number ?? '').replaceAll(/\D/gu, '').slice(0, 19);
  if (digits === '' && last4 !== undefined)
    return [HIDDEN.repeat(4), HIDDEN.repeat(4), HIDDEN.repeat(4), last4];
  let from = 0;
  return groupsFor(digits).map((size) => {
    const group = digits.slice(from, from + size);
    from += size;
    return group.padEnd(size, HIDDEN);
  });
}
