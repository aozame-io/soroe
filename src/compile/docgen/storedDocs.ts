/** The file of the docgen of packages (./packageCache.ts). One that does not fit is read anew. */
import {
  array,
  boolean,
  lazy,
  nullable,
  object,
  optional,
  tuple,
  union,
  type GenericSchema,
} from '#vendor/valibot.js';

import { listOf, Table, tableOf } from '../../shared/model/lists';
import { FilePath, Word } from '../../shared/model/names';
import { amount, text } from '../../shared/model/text';
import type { ComponentDoc } from './react';
import type { DocgenType } from './types';

/** Written by Soroe itself: a type can be long, and nothing of it may be cut. */
const Written = text('Written', { min: 0, max: 10_000_000 });

const Type: GenericSchema<unknown, DocgenType> = object({
  name: Written,
  raw: optional(Written),
  value: optional(union([array(object({ value: Written })), array(lazy(() => Type))])),
});

const Prop = object({
  required: boolean(),
  description: Written,
  type: Type,
  defaultValue: optional(object({ value: Written })),
  source: optional(FilePath),
  parent: optional(Written),
  tags: optional(tableOf(Word, listOf(Written))),
});

const Described = tableOf(Word, object({ description: Written }));

const Doc: GenericSchema<unknown, ComponentDoc> = object({
  name: Written,
  exported: Written,
  info: object({
    displayName: Written,
    description: Written,
    props: tableOf(Word, Prop),
    events: optional(Described),
    slots: optional(Described),
    exposed: optional(Described),
  }),
  jsDocTags: optional(tableOf(Word, listOf(Written))),
  file: optional(FilePath),
});

/** A place in one of the lists below. */
const Place = amount('Place', { min: 0, max: Number.MAX_SAFE_INTEGER, whole: true });

/** A run of observed.ts: places in `asked` of what it saw itself, and the runs whose results it used. */
export type Node = [own: number[], parts: number[]];
const Node: GenericSchema<unknown, Node> = tuple([array(Place), array(Place)]);

export const Entry = object({ doc: nullable(Doc), node: Place });

export const Stored = object({
  version: Word,
  /** Everything that was looked at, once each, with what it answered then. */
  asked: array(Written),
  answers: array(nullable(Written)),
  nodes: array(Node),
  /** Each is an {@link Entry}, checked when it is asked for. */
  entries: Table,
});
