/**
 * Text, numbers and tables from outside, each with a name (a brand) and limits. The same rules as in
 * Soroe itself: docs/DATA.md of its repository.
 */
import {
  array,
  brand,
  custom,
  fallback,
  type GenericSchema,
  type InferOutput,
  maxLength,
  maxValue,
  minLength,
  minValue,
  number,
  pipe,
  safeParse,
  string,
  transform,
  unknown,
} from 'valibot';

export const text = <const Name extends string>(
  name: Name,
  { min = 1, max }: { min?: number; max: number },
) => pipe(string(), minLength(min), maxLength(max), brand(name));

/** A number within limits, both included. */
export const amount = <const Name extends string>(
  name: Name,
  { min, max }: { min: number; max: number },
) => pipe(number(), minValue(min), maxValue(max), brand(name));

/** `undefined` for a value that does not fit. */
export function read<const S extends GenericSchema>(
  model: S,
  value: unknown,
): InferOutput<S> | undefined {
  const result = safeParse(model, value);
  return result.success ? result.output : undefined;
}

/** An object of any keys and values, passed on as it is. */
export const isTable = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
export const Table = custom<Record<string, unknown>>(isTable);

/** A list of which each item is checked by itself: one that does not fit is left out. */
export const listOf = <Item>(item: GenericSchema<unknown, Item>) =>
  pipe(
    fallback(array(unknown()), []),
    transform((values) =>
      values.flatMap((value) => {
        const result = safeParse(item, value);
        return result.success ? [result.output] : [];
      }),
    ),
  );

/** The same for an object used as a table. */
export const tableOf = <Item>(item: GenericSchema<unknown, Item>) =>
  pipe(
    fallback(Table, {}),
    transform((values) =>
      Object.fromEntries(
        Object.entries(values).flatMap(([key, value]) => {
          const result = safeParse(item, value);
          return result.success ? [[key, result.output] as const] : [];
        }),
      ),
    ),
  );

/** `undefined` also for text that is not JSON. */
export function readJson<const S extends GenericSchema>(
  model: S,
  json: string,
): InferOutput<S> | undefined {
  try {
    return read(model, JSON.parse(json));
  } catch {
    return undefined;
  }
}

/** JSON of any shape, as someone types it for a prop; `undefined` when it is none. */
export function anyJson(json: string): { value: unknown } | undefined {
  try {
    return { value: JSON.parse(json) };
  } catch {
    return undefined;
  }
}

const Glob = text('Glob', { max: 4096 });

/** An option of the addon in the config. One that is wrong would silently find no file. */
export function globOf(option: string, value: unknown): string | undefined {
  const glob = read(Glob, value);
  if (value !== undefined && glob === undefined)
    throw new Error(
      `The option "${option}" must be a pattern of file names, such as "src/**/*.json"`,
    );
  return glob;
}
