/** The models of the arguments that several tools take. */
import { array, object, optional, union, type InferOutput } from '#vendor/valibot.js';

import { Table } from '../../shared/model/lists';
import { Path, StoryId, Word } from '../../shared/model/names';

/** Args and globals are the project's own: they are not looked into. */
const LOOK = { props: optional(Table), globals: optional(Table) };

const ById = object({ storyId: StoryId, ...LOOK });
const ByFile = object({
  absoluteStoryPath: Path,
  exportName: Word,
  explicitStoryName: optional(Word),
  ...LOOK,
});

/** A story an agent names: by id, or by its file and export. */
export const StoryInput = union([ById, ByFile]);
export type StoryInput = InferOutput<typeof StoryInput>;
export const StoryInputs = array(StoryInput);

/** A published catalog knows only ids: an item without one gets its own answer. */
export const PublishedInputs = array(object({ storyId: optional(StoryId), ...LOOK }));
