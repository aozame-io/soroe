/**
 * Data of several values of which each is checked by itself: the ones that do not fit are left out,
 * with a note (./notes.ts), and the others count.
 */
import {
  array,
  check,
  fallback,
  pipe,
  record,
  safeParse,
  string,
  transform,
  unknown,
  type GenericSchema,
  type InferOutput,
} from '#vendor/valibot.js';

import { at, isNoting, note, noting, pass, reasonOf } from './notes';

/** The value at `part` in a list of its own, or an empty list with a note, for `flatMap`. */
export function kept<Item>(
  model: GenericSchema<unknown, Item>,
  part: string | number,
  value: unknown,
): Item[] {
  if (!isNoting()) {
    const result = safeParse(model, value);
    return result.success ? [result.output] : [];
  }
  return at(part, () => {
    const { result, notes } = noting(() => safeParse(model, value));
    notes.forEach(pass);
    if (result.success) return [result.output];
    note(`was ignored: ${reasonOf(result.issues[0])}`);
    return [];
  });
}

/** An object of any keys and values. To Valibot, a list is one too, with numbers for keys. */
export const Table = pipe(
  unknown(),
  check((value) => !Array.isArray(value), 'expected an object, received a list'),
  record(string(), unknown()),
);

/** What `[condition && 'item']` leaves in a list: no item, and no mistake to tell of. */
const isGap = (value: unknown): boolean => value === false || value === null || value === undefined;

/** A list, refused when it is none: for a config, where the default counts then. */
export const itemsOf = <Item>(item: GenericSchema<unknown, Item>) =>
  pipe(
    array(unknown()),
    transform((values) => values.flatMap((value, i) => (isGap(value) ? [] : kept(item, i, value)))),
  );

/** The same, but empty for anything that is not a list. */
export const listOf = <Item>(item: GenericSchema<unknown, Item>) => fallback(itemsOf(item), []);

/** An object used as a table, by its keys and values. */
export const tableOf = <Key extends string, Item>(
  key: GenericSchema<unknown, Key>,
  item: GenericSchema<unknown, Item>,
) =>
  pipe(
    Table,
    transform((values) =>
      Object.fromEntries(
        Object.entries(values).flatMap(([name, value]) =>
          kept(key, name, name).flatMap((k) => kept(item, name, value).map((v) => [k, v] as const)),
        ),
      ),
    ),
  );

/** An object whose fields may all be missing, as in a config. */
export const fieldsOf = <const Fields extends Record<string, GenericSchema>>(fields: Fields) =>
  pipe(
    Table,
    transform((values) => {
      const found = Object.entries(fields).flatMap(([name, model]) =>
        values[name] === undefined
          ? []
          : kept(model, name, values[name]).map((value) => [name, value] as const),
      );
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 上で、名前ごとにその名前のモデルの出力を入れている。fromEntries は名前ごとの型を持てない
      return Object.fromEntries(found) as {
        [Name in keyof Fields]?: InferOutput<Fields[Name]> | undefined;
      };
    }),
  );
