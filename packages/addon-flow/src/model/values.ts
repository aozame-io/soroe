/**
 * Text, numbers and tables from outside, each with a name (a brand) and limits. The same rules as in
 * Soroe itself: docs/DATA.md of its repository. The messages are for the one who wrote the file.
 */
import {
  brand,
  check,
  custom,
  type GenericSchema,
  type InferOutput,
  maxLength,
  maxValue,
  minValue,
  number,
  optional,
  pipe,
  safeParse,
  string,
  transform,
  unknown,
} from 'valibot';

const isBlank = (value: unknown): boolean => typeof value !== 'string' || value.trim() === '';

/** The value of a field, `null` when there is none: the model after it then says what is missing. */
export const Anything = optional(unknown(), null);

/** Text that has to be there. `key` is its name in the file, `needs` what to say when it is missing. */
export const text = <const Name extends string>(
  name: Name,
  { key, max, needs = ` needs "${key}", a text` }: { key: string; max: number; needs?: string },
) =>
  pipe(
    Anything,
    string(needs),
    check((value) => !isBlank(value), needs),
    maxLength(
      max,
      ({ received }) => `: "${key}" has ${received} characters, and may have ${String(max)}`,
    ),
    brand(name),
  );

/** The same for text that may be missing, which it also is when it is empty or no text. */
export const maybeText = <const Name extends string>(
  name: Name,
  limits: { key: string; max: number },
) =>
  pipe(
    Anything,
    transform((value) => (isBlank(value) ? undefined : value)),
    optional(text(name, limits)),
  );

/** Pixels, more than none. */
export const pixels = <const Name extends string>(name: Name, message: string) =>
  pipe(number(message), minValue(1, message), maxValue(100_000, message), brand(name));

export const isTable = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
/** An object of any keys and values, passed on as it is. */
export const table = (message: string) => custom<Record<string, unknown>>(isTable, message);

/** `undefined` for a value that does not fit. */
export function read<const S extends GenericSchema>(
  model: S,
  value: unknown,
): InferOutput<S> | undefined {
  const result = safeParse(model, value);
  return result.success ? result.output : undefined;
}

const Glob = text('Glob', { key: 'glob', max: 4096 });

/** An option of the addon in the config. One that is wrong would silently find no file. */
export function globOf(option: string, value: unknown): string | undefined {
  const glob = read(Glob, value);
  if (value !== undefined && glob === undefined)
    throw new Error(
      `The option "${option}" must be a pattern of file names, such as "src/**/*.json"`,
    );
  return glob;
}
