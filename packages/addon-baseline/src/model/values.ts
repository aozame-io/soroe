/**
 * Text, numbers and tables from outside, each with a name (a brand) and limits. The same rules as in
 * Soroe itself: docs/DATA.md of its repository.
 */
import {
  brand,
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
