/**
 * Where data from outside gets in: each function takes a model and gives the checked value, or
 * `undefined` when it does not fit. What goes on from here has the type of the model's output.
 */
import { safeParse, type GenericSchema, type InferOutput } from '#vendor/valibot.js';

export function read<const S extends GenericSchema>(
  model: S,
  value: unknown,
): InferOutput<S> | undefined {
  const result = safeParse(model, value);
  return result.success ? result.output : undefined;
}

/** `undefined` also for text that is not JSON. */
export function readJson<const S extends GenericSchema>(
  model: S,
  json: string,
): InferOutput<S> | undefined {
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch {
    return undefined;
  }
  return read(model, value);
}

/** The JSON of a request, a response or a file (`Bun.file`); `undefined` also when it cannot be read. */
export async function readBody<const S extends GenericSchema>(
  model: S,
  body: { json: () => Promise<unknown> },
): Promise<InferOutput<S> | undefined> {
  let value: unknown;
  try {
    value = await body.json();
  } catch {
    return undefined;
  }
  return read(model, value);
}
