/** The choices of the format panel for lines: how they are dashed, and what stands at their ends. */
import { NO_ARROW, type Arrow } from './model';

export const DASHES: Readonly<Record<string, readonly number[]>> = {
  solid: [],
  dashed: [3, 3],
  dotted: [1, 3],
};
export const dashName = (dash: readonly number[]): string =>
  dash.length === 0 ? 'solid' : (dash[0] ?? 0) <= 1 ? 'dotted' : 'dashed';

/** Forms that are offered hollow as well. */
const HOLLOW = 'Hollow';
export const ARROW_KEYS: readonly string[] = [
  'none',
  'classic',
  'open',
  'block',
  'blockHollow',
  'oval',
  'cross',
  'diamond',
  'diamondHollow',
  'ERone',
  'ERmandOne',
  'ERmany',
  'ERoneToMany',
  'ERzeroToOne',
  'ERzeroToMany',
];
export const keyOfArrow = ({ head, filled }: Arrow): string =>
  !filled && (head === 'block' || head === 'diamond') ? `${head}${HOLLOW}` : head;

/** The signs of a database diagram have circles that the line does not show through. */
const isOpen = (key: string): boolean => key.endsWith(HOLLOW) || key.startsWith('ER');
export function arrowOf(key: string, before: Arrow): Arrow {
  if (key === 'none') return { ...before, head: 'none' };
  const size = before.head === 'none' ? NO_ARROW.size : before.size;
  return { head: key.replace(HOLLOW, ''), size, filled: !isOpen(key) };
}
