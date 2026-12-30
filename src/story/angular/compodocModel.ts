/**
 * Compodoc's `documentation.json`, as far as the args table is made from it. What does not fit is left
 * out, and the rest of the class still has its rows. The file of a real project has megabytes, so a
 * class is checked when its component is asked for.
 */
import {
  array,
  boolean,
  fallback,
  object,
  optional,
  pipe,
  transform,
  union,
  type GenericSchema,
  type InferOutput,
} from '#vendor/valibot.js';

import { listOf, Table } from '../../shared/model/lists';
import { read } from '../../shared/model/read';
import { amount, cutText, text } from '../../shared/model/text';

/** A field that may be missing, and counts as missing when it does not fit. */
const maybe = <Output>(model: GenericSchema<unknown, Output>) =>
  fallback(optional(model), undefined);

const Name = text('CompodocName', { min: 0, max: 1000 });
/** A type or a value as the source writes it. It is read further, so it is never cut. */
const Code = text('CompodocCode', { min: 0, max: 1_000_000 });
const Shown = cutText('CompodocText', { max: 20_000 });

const Member = object({
  name: Name,
  type: maybe(Code),
  defaultValue: maybe(Code),
  description: maybe(Shown),
  rawdescription: maybe(Shown),
  optional: maybe(boolean()),
  required: maybe(boolean()),
  line: maybe(amount('Line', { min: 0, max: 100_000_000, whole: true })),
  /** Only a method has them. */
  args: maybe(listOf(object({ name: maybe(Name), type: maybe(Code), optional: maybe(boolean()) }))),
  returnType: maybe(Code),
  decorators: listOf(object({ name: Name })),
  jsdoctags: listOf(object({ tagName: object({ escapedText: Name }), comment: maybe(Shown) })),
});
export type Member = InferOutput<typeof Member>;

const Members = listOf(Member);
const Entry = object({
  type: maybe(Name),
  properties: Members,
  methods: Members,
  propertiesClass: Members,
  methodsClass: Members,
  inputsClass: Members,
  outputsClass: Members,
});
export type Entry = InferOutput<typeof Entry>;

/** A class: its name finds it, and the rest of it waits in `raw`. */
const Found = pipe(
  Table,
  transform((raw) => ({ raw, name: raw['name'] })),
  object({ raw: Table, name: Name }),
);
const Group = listOf(Found);

const EnumValue = union([
  Code,
  amount('EnumNumber', { min: -Number.MAX_VALUE, max: Number.MAX_VALUE, whole: false }),
]);

const Miscellaneous = object({
  typealiases: listOf(object({ name: Name, rawtype: maybe(Code) })),
  enumerations: listOf(
    object({ name: Name, childs: maybe(array(object({ value: maybe(EnumValue) }))) }),
  ),
});

const Documentation = object({
  components: Group,
  directives: Group,
  pipes: Group,
  injectables: Group,
  classes: Group,
  miscellaneous: fallback(Miscellaneous, { typealiases: [], enumerations: [] }),
});
export type Documentation = InferOutput<typeof Documentation>;

/** By what the project handed over: every component asks, and the file stays the same. */
const known = new WeakMap<object, Documentation>();

export function documentationOf(json: unknown): Documentation | undefined {
  if (typeof json !== 'object' || json === null) return undefined;
  const found = known.get(json) ?? read(Documentation, read(Table, json));
  if (found !== undefined) known.set(json, found);
  return found;
}

/** The class called `name`. Components come first, as in Storybook. */
export function entryOf(name: string, json: Documentation): Entry | undefined {
  const { components, directives, pipes, injectables, classes } = json;
  const found = [components, directives, pipes, injectables, classes]
    .flat()
    .find((entry) => entry.name === name);
  return read(Entry, found?.raw);
}
