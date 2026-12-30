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

import { fieldsOf, listOf, tableOf } from '../../shared/model/lists';
import { Path, Word } from '../../shared/model/names';
import { text } from '../../shared/model/text';

/** Angular takes a list, and for some options also a single value in its place. */
const oneOrMore = <Item>(item: GenericSchema<unknown, Item>) =>
  pipe(
    unknown(),
    transform((value): unknown[] => (Array.isArray(value) ? value : [value])),
    listOf(item),
  );

/** Of a build, or of Storybook's own target, which can have the same options and names its build. */
const Options = fieldsOf({
  browserTarget: Word,
  experimentalZoneless: boolean(),
  styles: oneOrMore(union([Path, fieldsOf({ input: Path, inject: boolean() })])),
  polyfills: oneOrMore(Path),
  assets: oneOrMore(union([Path, fieldsOf({ input: Path, output: Path })])),
  stylePreprocessorOptions: fieldsOf({ includePaths: listOf(Path) }),
});
export type BuildOptions = InferOutput<typeof Options>;

const Targets = tableOf(Word, fieldsOf({ builder: Word, options: Options }));
export type Targets = InferOutput<typeof Targets>;
const Project = fieldsOf({
  projectType: Word,
  /** Empty when the application is the workspace itself. */
  sourceRoot: text('SourceRoot', { min: 0, max: 4096 }),
  architect: Targets,
  targets: Targets,
});

export const Workspace = fieldsOf({ projects: tableOf(Word, Project) });
export type Workspace = InferOutput<typeof Workspace>;

/** The setting of a tsconfig that makes Bun write types into the compiled code. */
export const Tsconfig = fieldsOf({
  extends: oneOrMore(Path),
  compilerOptions: fieldsOf({ emitDecoratorMetadata: boolean() }),
});

/** Of `@angular/core`'s package.json. */
export const Versioned = fieldsOf({ version: Word });
