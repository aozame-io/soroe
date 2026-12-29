/**
 * Data from outside, each text with a name (a brand) and limits. The same rules as in Soroe itself:
 * docs/DATA.md of its repository.
 */
import {
  array,
  brand,
  type GenericSchema,
  type InferOutput,
  maxLength,
  minLength,
  object,
  picklist,
  pipe,
  record,
  safeParse,
  string,
} from 'valibot';

const text = <const Name extends string>(
  name: Name,
  { min = 1, max }: { min?: number; max: number },
) => pipe(string(), minLength(min), maxLength(max), brand(name));

/** What a file holds → its name. The name changes with what is in it. */
export const FileList = record(
  text('SearchFileKind', { max: 50 }),
  text('SearchFileName', { max: 100 }),
);

/** The words of the model's table, in its order. */
export const Words = array(text('ModelWord', { max: 200 }));

/** What can be found, in the order of the vectors. */
export const Findings = array(
  object({
    kind: picklist(['page', 'component', 'prop', 'story']),
    id: text('FindingId', { max: 1000 }),
    name: text('FindingName', { min: 0, max: 1000 }),
    text: text('FindingText', { min: 0, max: 1000 }),
  }),
);

/** `undefined` for a value that does not fit. */
export function read<const S extends GenericSchema>(
  model: S,
  value: unknown,
): InferOutput<S> | undefined {
  const result = safeParse(model, value);
  return result.success ? result.output : undefined;
}

/** The same, from a JSON text. */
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
