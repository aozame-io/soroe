/**
 * Text and numbers from outside. Every one gets a name (a brand) and limits, so that a story id
 * cannot be passed where a path is wanted, and nothing of any length gets in. Fixed words need no
 * brand: they are a `literal` or a `picklist`. The rules are in docs/DATA.md.
 *
 * Lengths are those of JavaScript strings (UTF-16 units): most characters count as 1, emoji as 2.
 */
import {
  brand,
  check,
  fallback,
  maxLength,
  maxValue,
  minLength,
  minValue,
  number,
  pipe,
  string,
  transform,
  unknown,
} from '#vendor/valibot.js';

import { note } from './notes';

type Limits = { min: number; max: number };

/** Text that is refused outside its limits: ids, paths, and what someone types into Soroe. */
export const text = <const Name extends string>(name: Name, { min, max }: Limits) =>
  pipe(string(), minLength(min), maxLength(max), brand(name));

function cut(value: string, max: number): string {
  if (value.length <= max) return value;
  note(`has ${String(value.length)} characters and was cut to ${String(max)}`);
  // The cut may fall in the middle of an emoji: its first half goes too
  return `${value.slice(0, max - 1).replace(/[\uD800-\uDBFF]$/u, '')}…`;
}

/** Text that is only shown: one that is too long is cut to `max`, with a note, and ends with `…`. */
export const cutText = <const Name extends string>(name: Name, { max }: Pick<Limits, 'max'>) =>
  pipe(
    string(),
    transform((value) => cut(value, max)),
    maxLength(max),
    brand(name),
  );

/**
 * `cutText` for a catalog's or an addon's data, where one that is missing is empty: neither may keep
 * the rest from being shown.
 */
export const shownText = <const Name extends string>(name: Name, limits: Pick<Limits, 'max'>) =>
  pipe(fallback(string(), ''), cutText(name, limits));

/** A number within limits, both included. NaN and the infinities are always refused. */
export const amount = <const Name extends string>(
  name: Name,
  { min, max, whole }: Limits & { whole: boolean },
) =>
  pipe(
    number(),
    minValue(min),
    maxValue(max),
    check((value) => !whole || Number.isInteger(value), 'Invalid integer'),
    brand(name),
  );

/**
 * A number that is only shown or counts as "about": the nearest one within the limits, and `or` for
 * what is no number. It never keeps the rest of its data from being used.
 */
export const nearest = <const Name extends string>(
  name: Name,
  { min, max, or }: Limits & { or: number },
) =>
  pipe(
    unknown(),
    transform((value) =>
      typeof value === 'number' && !Number.isNaN(value) ? Math.min(max, Math.max(min, value)) : or,
    ),
    amount(name, { min, max, whole: false }),
  );
