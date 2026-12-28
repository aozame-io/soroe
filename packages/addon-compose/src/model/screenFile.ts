/** The shape of a `*.screen.json` file. The messages are for the one who wrote it. */
import {
  array,
  brand,
  custom,
  type GenericSchema,
  type InferIssue,
  type InferOutput,
  intersect,
  lazy,
  maxLength,
  object,
  optional,
  picklist,
  pipe,
  safeParse,
  string,
  union,
} from 'valibot';

import { LAYOUTS, type LayoutName } from '../layouts';
import type { Props } from '../tree';
import { isTable, text } from './values';

export const StoryId = text('StoryId', { max: 1000 });
export const Part = union(
  [object({ story: StoryId }), object({ layout: picklist(LAYOUTS) })],
  `a part needs "story" (an id) or "layout" (${LAYOUTS.join(', ')})`,
);

const MAX_TITLE = 500;
export const Title = pipe(
  string('"title" must be a text'),
  maxLength(
    MAX_TITLE,
    ({ received }) => `"title" has ${received} characters, and may have ${String(MAX_TITLE)}`,
  ),
  brand('ScreenTitle'),
);

type FileNode = ({ layout: LayoutName } | { story: InferOutput<typeof StoryId> }) & {
  props?: Props | undefined;
  children?: FileNode[] | undefined;
};

const Node: GenericSchema<unknown, FileNode> = pipe(
  custom<Props>(isTable, 'a part must be an object'),
  intersect([
    object({
      props: optional(custom<Props>(isTable, '"props" must be an object')),
      children: optional(
        array(
          lazy(() => Node),
          '"children" must be a list',
        ),
      ),
    }),
    Part,
  ]),
);

const File = pipe(
  custom<Props>(isTable, 'A screen file must hold an object'),
  object({ title: optional(Title), root: optional(Node) }),
);

/** `root.0.1: …`: the place of the part in the file, by the numbers of the lists it is in. */
function say({ message, path }: InferIssue<typeof File>): string {
  const keys = path?.map(({ key }) => key) ?? [];
  if (keys[0] !== 'root') return message;
  const place = keys.filter((key) => key !== 'children' && key !== 'props');
  return `${place.join('.')}: ${message}`;
}

/** Throws an error that names the place when a part is wrong. */
export function readFile(content: unknown): InferOutput<typeof File> {
  const result = safeParse(File, content);
  if (result.success) return result.output;
  throw new Error(say(result.issues[0]));
}

/** The same from the text of a file. For text that is no JSON, the error of `JSON.parse` tells where. */
export const readFileText = (json: string): InferOutput<typeof File> => readFile(JSON.parse(json));
