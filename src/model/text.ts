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
} from '#vendor/valibot.js';

type Limits = { min: number; max: number };

/** Text that is refused outside its limits: ids, paths, and what someone types into Soroe. */
export const text = <const Name extends string>(name: Name, { min, max }: Limits) =>
  pipe(string(), minLength(min), maxLength(max), brand(name));

const cut = (value: string, max: number): string =>
  // The cut may fall in the middle of an emoji: its first half goes too
  value.length <= max ? value : `${value.slice(0, max - 1).replace(/[\uD800-\uDBFF]$/u, '')}…`;

/**
 * Text that is only shown, from a catalog, a config or an addon. One that is too long is cut to `max`
 * and ends with `…`, and one that is missing is empty: neither may keep the rest from being shown.
 */
export const shownText = <const Name extends string>(name: Name, { max }: Pick<Limits, 'max'>) =>
  pipe(
    fallback(string(), ''),
    transform((value) => cut(value, max)),
    maxLength(max),
    brand(name),
  );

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
