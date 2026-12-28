/** What the panel, the canvas and the dev server tell each other (../shared.ts), as it arrives. */
import {
  array,
  boolean,
  type GenericSchema,
  integer,
  lazy,
  object,
  optional,
  picklist,
  pipe,
  union,
} from 'valibot';

import type { ScreenNode } from '../tree';
import { Part, StoryId, Title } from './screenFile';
import { amount, listOf, Table, tableOf, text } from './values';

const FileKey = text('FileKey', { max: 1000 });
/** The place in the file (`root.0.1`), so a deep tree has long ones. */
export const NodeId = text('NodeId', { max: 10_000 });
const Code = text('Code', { min: 0, max: 10_000_000 });

const Node: GenericSchema<unknown, ScreenNode> = object({
  id: NodeId,
  part: Part,
  props: Table,
  children: array(lazy(() => Node)),
});

const Field = object({
  name: text('PropName', { max: 1000 }),
  kind: picklist(['boolean', 'json', 'number', 'select', 'text']),
  options: optional(
    listOf(
      union([
        boolean(),
        amount('OptionNumber', { min: -Number.MAX_VALUE, max: Number.MAX_VALUE }),
        text('OptionText', { min: 0, max: 100_000 }),
      ]),
    ),
  ),
});

const PartInfo = object({
  name: text('ComponentName', { min: 0, max: 1000 }),
  fields: listOf(Field),
  values: Table,
  holds: boolean(),
  customRender: boolean(),
});

const PaletteStory = object({
  id: StoryId,
  title: text('ShownTitle', { min: 0, max: 1000 }),
  name: text('ShownName', { min: 0, max: 1000 }),
});

export const Drawn = object({
  key: FileKey,
  title: optional(Title),
  saved: Node,
  root: Node,
  parts: tableOf(PartInfo),
  palette: listOf(PaletteStory),
  code: Code,
  editing: boolean(),
});

export const Draft = object({ key: FileKey, root: Node, selected: NodeId, editing: boolean() });

export const Drag = union([object({ part: Part }), object({ node: NodeId })]);
const Index = pipe(amount('ChildIndex', { min: 0, max: 1_000_000 }), integer());
export const Drop = object({ drag: Drag, place: object({ parent: NodeId, index: Index }) });

/** Which screen a request is for: enough to answer it, also when the rest does not fit. */
export const Asked = object({ key: FileKey });
export const Save = object({ key: FileKey, screen: Code, as: optional(Title) });
export const Saved = object({
  key: FileKey,
  error: optional(text('SaveError', { min: 0, max: 100_000 })),
  as: optional(Title),
});

/** `parameters.compose` of a screen, as `screen()` writes it. */
export const Own = object({ key: FileKey });
