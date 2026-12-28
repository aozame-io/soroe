/** `parameters.baseline`, which a story file may hold in any shape: what does not fit counts as not given. */
import {
  array,
  boolean,
  fallback,
  type InferOutput,
  object,
  picklist,
  pipe,
  transform,
  union,
  unknown,
} from 'valibot';

import { amount, read, text } from './values';

const FeatureId = text('FeatureId', { max: 500 });
const Year = amount('Year', { min: 0, max: 9999 });

const Parameters = object({
  target: fallback(union([picklist(['widely', 'newly']), Year]), 'widely'),
  test: fallback(picklist(['todo', 'error', 'off']), 'todo'),
  ignore: pipe(
    fallback(array(unknown()), []),
    transform((ids) => ids.flatMap((id) => read(FeatureId, id) ?? [])),
  ),
  /** `parameters.baseline.disable`, as for any addon. */
  disable: fallback(boolean(), false),
});

export const readParameters = (value: unknown): InferOutput<typeof Parameters> =>
  read(Parameters, value) ?? { target: 'widely', test: 'todo', ignore: [], disable: false };
