/**
 * Entry of vendor/valibot.js (scripts/vendor.ts): the parts of Valibot that Soroe checks data from
 * outside with (docs/DATA.md). Only what is named here is bundled, so add a name when a model needs it.
 */
export {
  array,
  boolean,
  brand,
  check,
  custom,
  fallback,
  guard,
  integer,
  lazy,
  literal,
  looseObject,
  maxLength,
  maxValue,
  minLength,
  minValue,
  null_,
  nullable,
  number,
  object,
  optional,
  parse,
  picklist,
  pipe,
  record,
  regex,
  safeParse,
  string,
  transform,
  tuple,
  union,
  unknown,
  variant,
} from 'valibot';
export type { BaseIssue, GenericSchema, InferInput, InferOutput } from 'valibot';
