/**
 * The models of a catalog's manifests (./load.ts), which soroe, Storybook 11 or anyone else wrote.
 * What does not fit is left out: one odd component must not keep an agent from the others.
 */
import {
  array,
  boolean,
  fallback,
  guard,
  looseObject,
  object,
  pipe,
  transform,
  unknown,
} from '#vendor/valibot.js';

import { fieldsOf, listOf, Table, tableOf } from '../model/lists';
import { Address, FilePath, StoryId, Title, Word } from '../model/names';
import { cutText } from '../model/text';

/** Markdown, code and types, printed as they are. */
const Printed = cutText('PrintedText', { max: 1_000_000 });

export const Reference = object({ $ref: Address });

export const Entry = pipe(Table, looseObject({ id: StoryId }));

export const StoryModel = pipe(
  fieldsOf({
    id: StoryId,
    name: Title,
    description: Printed,
    summary: Printed,
    snippet: Printed,
  }),
  guard((s): s is typeof s & { name: string } => s.name !== undefined, 'it has no `name`'),
);

export const PageModel = fieldsOf({
  name: Title,
  path: FilePath,
  title: Title,
  summary: Printed,
  content: Printed,
});

const DocgenError = pipe(
  fieldsOf({ name: Title, message: Printed }),
  guard((e): e is typeof e & { message: string } => e.message !== undefined, 'it has no `message`'),
  transform(({ name = 'Error', message }) => ({ name, message })),
);

/** A tag may have one value instead of a list. */
const TagValues = pipe(
  unknown(),
  transform((value) => (Array.isArray(value) ? value : [value]).map(String)),
  array(Printed),
);

export const DocgenModel = fieldsOf({
  name: Title,
  description: Printed,
  summary: Printed,
  import: Printed,
  apiDescription: Printed,
  jsDocTags: tableOf(Word, TagValues),
  error: DocgenError,
});

export const Names = listOf(Word);

const Type = fieldsOf({
  name: Printed,
  raw: Printed,
  /** As it is written, with the type parameters of the component. */
  declared: Printed,
  /** The members of a union. */
  value: listOf(fallback(fieldsOf({ value: Printed }), {})),
});

const PropModel = fieldsOf({
  description: Printed,
  type: Type,
  defaultValue: fieldsOf({ value: Printed }),
  required: boolean(),
});

/** What react-docgen-typescript and component-meta say of the props. One that is odd has no details. */
export const PropsModel = fieldsOf({
  typeParams: Printed,
  props: tableOf(Word, fallback(PropModel, {})),
});
