/** Lists of which each item is checked by itself: the ones that do not fit are left out. */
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
} from '#vendor/valibot.js';

/** The item in a list of its own, or an empty list, for `flatMap`. */
function kept<Item>(model: GenericSchema<unknown, Item>, value: unknown): Item[] {
  const result = safeParse(model, value);
  return result.success ? [result.output] : [];
}

/** Anything that is not a list is an empty one. */
export const listOf = <Item>(item: GenericSchema<unknown, Item>) =>
  pipe(
    fallback(array(unknown()), []),
    transform((values) => values.flatMap((value) => kept(item, value))),
  );

/** The same for an object used as a table, by its keys and values. Anything else is refused. */
export const tableOf = <Key extends string, Item>(
  key: GenericSchema<unknown, Key>,
  item: GenericSchema<unknown, Item>,
) =>
  pipe(
    unknown(),
    // To Valibot, a list is a record with numbers for keys
    check((value) => !Array.isArray(value), 'Invalid table'),
    record(string(), unknown()),
    transform((table) =>
      Object.fromEntries(
        Object.entries(table).flatMap(([name, value]) =>
          kept(key, name).flatMap((k) => kept(item, value).map((v) => [k, v] as const)),
        ),
      ),
    ),
  );
