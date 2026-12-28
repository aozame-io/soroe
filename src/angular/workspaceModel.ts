/** What Soroe reads of a workspace's `angular.json`. */
import {
  boolean,
  pipe,
  transform,
  union,
  unknown,
  type GenericSchema,
  type InferOutput,
} from '#vendor/valibot.js';

import { fieldsOf, listOf, tableOf } from '../model/lists';
import { Path, Word } from '../model/names';
import { text } from '../model/text';

/** Angular takes a list, and for some options also a single value in its place. */
const oneOrMore = <Item>(item: GenericSchema<unknown, Item>) =>
  pipe(
    unknown(),
    transform((value): unknown[] => (Array.isArray(value) ? value : [value])),
    listOf(item),
  );

const Options = fieldsOf({
  styles: oneOrMore(union([Path, fieldsOf({ input: Path, inject: boolean() })])),
  polyfills: oneOrMore(Path),
  assets: oneOrMore(union([Path, fieldsOf({ input: Path, output: Path })])),
  stylePreprocessorOptions: fieldsOf({ includePaths: listOf(Path) }),
});
export type BuildOptions = InferOutput<typeof Options>;

const Targets = fieldsOf({ build: fieldsOf({ options: Options }) });
const Project = fieldsOf({
  projectType: Word,
  /** Empty when the application is the workspace itself. */
  sourceRoot: text('SourceRoot', { min: 0, max: 4096 }),
  architect: Targets,
  targets: Targets,
});

export const Workspace = fieldsOf({ projects: tableOf(Word, Project) });
export type Workspace = InferOutput<typeof Workspace>;
