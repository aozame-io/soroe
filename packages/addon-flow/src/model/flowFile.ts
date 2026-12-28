/**
 * The shape of a `*.flow.json` file, part by part. Each message goes on after the place that it is
 * about (`Node "shop"`), which the reader (../flow.ts) knows. Fields of Story Flow that are only drawn
 * by that addon are not looked at.
 */
import {
  array,
  type GenericSchema,
  type InferOutput,
  nullish,
  object,
  optional,
  pipe,
  safeParse,
  transform,
} from 'valibot';

import { Anything, isTable, maybeText, pixels, read, table, text } from './values';

const ID = { key: 'id', max: 1000 };
const LABEL = { key: 'label', max: 500 };
const NodeId = text('NodeId', ID);
const EdgeId = text('EdgeId', ID);
const ScenarioId = text('ScenarioId', ID);
const Label = maybeText('Label', LABEL);

const list = <Item>(key: string, item: GenericSchema<unknown, Item>) => {
  const message = `: "${key}" must be a list of objects`;
  return nullish(
    array(
      pipe(
        table(message),
        transform((value): unknown => value),
        item,
      ),
      message,
    ),
    [],
  );
};
const tables = (key: string) => list(key, table(''));

const SIZE = ': "x-screen" must be { "width": …, "height": … } in pixels';
const Size = optional(
  object({ width: pixels('ScreenWidth', SIZE), height: pixels('ScreenHeight', SIZE) }, SIZE),
);

/** The scenarios something is in. An entry that is no id is left out. */
const InScenarios = pipe(
  Anything,
  transform((ids) =>
    Array.isArray(ids) ? ids.flatMap((id: unknown) => read(ScenarioId, id) ?? []) : undefined,
  ),
);

/** `data` of a node or an edge: one that is no object is empty. */
const dataOf = <Data>(model: GenericSchema<unknown, Data>) =>
  pipe(
    Anything,
    transform((data) => (isTable(data) ? data : {})),
    model,
  );

export const FlowFileModel = pipe(
  table(' must hold an object'),
  object({
    'x-screen': Size,
    nodes: tables('nodes'),
    edges: tables('edges'),
    scenarios: tables('scenarios'),
    epic: Anything,
    title: maybeText('FlowTitle', { key: 'title', max: 500 }),
    variant: maybeText('FlowVariant', { key: 'variant', max: 500 }),
  }),
);
export const Epic = object({ epic: text('Epic', { key: 'epic', max: 500 }) });
export const Named = object({ id: NodeId });
export const NamedEdge = object({ id: EdgeId });

const STORY = ': a story needs "id", a text';
export const Node = object({
  id: NodeId,
  data: dataOf(
    object({
      label: text('Label', { ...LABEL, needs: ': "data" needs "label", a text' }),
      kind: Anything,
      stories: list(
        'stories',
        object({ id: text('StoryId', { ...ID, needs: STORY }), label: Label }),
      ),
      noStoryReason: maybeText('Reason', { key: 'noStoryReason', max: 20_000 }),
      scenarios: InScenarios,
      'x-screen': Size,
    }),
  ),
});

export const Edge = object({
  id: EdgeId,
  source: text('NodeId', { key: 'source', max: 1000 }),
  target: text('NodeId', { key: 'target', max: 1000 }),
  label: Label,
  data: dataOf(object({ scenarios: InScenarios })),
});

export const Scenario = object({ id: ScenarioId, label: Label });

/** The value, or an error that starts with `where`. */
export function needed<const S extends GenericSchema>(
  model: S,
  value: unknown,
  where: string,
): InferOutput<S> {
  const result = safeParse(model, value);
  if (result.success) return result.output;
  throw new Error(`${where}${result.issues[0].message}`);
}

/** The text of a file as JSON, still to be checked. For text that is none, the error tells where. */
export const parsed = (json: string): unknown => JSON.parse(json);
