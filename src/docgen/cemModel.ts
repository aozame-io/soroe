/**
 * Custom Elements Manifests, as far as docs are made from them: https://github.com/webcomponents/custom-elements-manifest.
 * What a tool wrote in another shape is left out, and the rest of the element still has its docs.
 * A declaration is checked when its element is asked for: a design system's manifest holds hundreds.
 */
import {
  boolean,
  fallback,
  object,
  optional,
  parse,
  picklist,
  pipe,
  transform,
  union,
  type GenericSchema,
  type InferOutput,
} from '#vendor/valibot.js';

import { listOf, Table } from '../model/lists';
import { FilePath } from '../model/names';
import { cutText, text } from '../model/text';
import type { CemDeclaration } from './cem';

/** A field that may be missing, and counts as missing when it does not fit. */
const maybe = <Output>(model: GenericSchema<unknown, Output>) =>
  fallback(optional(model), undefined);

const Shown = cutText('ElementText', { max: 20_000 });
const Type = object({ text: Shown });
/** Empty for the default slot. */
const Name = text('ElementPart', { min: 0, max: 1000 });
const Deprecated = union([boolean(), Shown]);

const item = {
  name: Name,
  description: maybe(Shown),
  summary: maybe(Shown),
  deprecated: maybe(Deprecated),
  type: maybe(Type),
  parsedType: maybe(Type),
  default: maybe(Shown),
};
const Item = object(item);

const Parameter = object({
  name: Name,
  optional: maybe(boolean()),
  rest: maybe(boolean()),
  type: maybe(Type),
  default: maybe(Shown),
});

const Member = object({
  ...item,
  kind: maybe(picklist(['field', 'method'])),
  privacy: maybe(Name),
  static: maybe(boolean()),
  readonly: maybe(boolean()),
  attribute: maybe(Name),
  parameters: maybe(listOf(Parameter)),
  return: maybe(object({ type: maybe(Type) })),
});

const Declaration = object({
  name: maybe(Name),
  tagName: maybe(Name),
  description: maybe(Shown),
  summary: maybe(Shown),
  deprecated: maybe(Deprecated),
  members: listOf(Member),
  attributes: listOf(object({ ...item, fieldName: maybe(Name) })),
  events: listOf(Item),
  slots: listOf(Item),
  cssProperties: listOf(object({ ...item, syntax: maybe(Shown) })),
  cssParts: listOf(Item),
  cssStates: listOf(Item),
});

/** The docs of a declaration of a {@link Manifest}. */
export const declarationOf = (raw: Record<string, unknown>): CemDeclaration => {
  const { name, ...rest } = parse(Declaration, raw);
  return { name: name ?? '', ...rest };
};

/** A declaration somewhere else: in another module, or in another package. */
const Reference = object({ name: Name, module: maybe(FilePath), package: maybe(Name) });

/** What finds a declaration, and what it is made of. The rest of it waits in `raw`. */
const Found = pipe(
  Table,
  transform((raw) => ({ raw, head: raw })),
  object({
    raw: Table,
    head: object({
      name: maybe(Name),
      tagName: maybe(Name),
      mixins: listOf(Reference),
      superclass: maybe(Reference),
    }),
  }),
);

export const Manifest = object({
  modules: listOf(
    object({
      path: maybe(FilePath),
      declarations: listOf(Found),
      exports: listOf(
        object({ kind: maybe(Name), name: maybe(Name), declaration: maybe(Reference) }),
      ),
    }),
  ),
});
export type Manifest = InferOutput<typeof Manifest>;
