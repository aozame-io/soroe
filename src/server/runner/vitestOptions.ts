/** What Soroe's Vitest plugin is called with, from the project's Vitest config. */
import { boolean, type InferOutput } from '#vendor/valibot.js';

import { fieldsOf, listOf, Table } from '../../shared/model/lists';
import { Path, Word } from '../../shared/model/names';

const Tags = listOf(Word);

export const VitestOptions = fieldsOf({
  cwd: Path,
  configDir: Path,
  tags: fieldsOf({ include: Tags, exclude: Tags, skip: Tags }),
  a11y: boolean(),
  /** Any values: they are the project's own globals. */
  initialGlobals: Table,
});
export type VitestOptions = InferOutput<typeof VitestOptions>;

/** What bin/vitest.js asks for when Vitest runs in Node. */
export const VitestOrder = fieldsOf({ root: Path, options: Table });
