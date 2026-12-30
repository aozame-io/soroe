/**
 * The tools at the start of the toolbar stand together by what they are for, with a line between two
 * kinds: the size on the screen, the conditions a story is shown in, a closer look, a review.
 */

/** A menu of the project (`globalTypes`) or a tool of an addon that is not named here. */
const OTHER = null;

const KINDS: readonly (readonly (string | null)[])[] = [
  ['zoom'],
  // The conditions a story is shown in
  [
    'storybook/viewport',
    'storybook/dark-mode',
    'global:theme',
    'storybook/themes/tool',
    'global:locale',
    'soroe/i18n/tool',
    'storybook/rtl/rtl-tool',
    'storybook/background',
    'storybook/a11y/vision',
    'soroe/devtools/rendering',
    OTHER,
  ],
  // A closer look at what is drawn
  [
    'storybook/measure-addon/tool',
    'storybook/outline',
    'soroe/color-picker/tool',
    'storybook/pseudo-states/tool',
    'soroe/devtools/inspect',
    'soroe/devtools/edits',
  ],
  // A review with other people, and what is handed to them
  ['soroe/pin-notes/tool', 'soroe/draw/tool', 'soroe/export/tool'],
];

type Place = { kind: number; at: number };

const places = new Map<string | null, Place>(
  KINDS.flatMap((ids, kind) => ids.map((id, at) => [id, { kind, at }] as const)),
);
const placeOf = (id: string): Place => places.get(id) ?? places.get(OTHER) ?? { kind: 0, at: 0 };

/** The kind of tool `id` is: tools of the same kind have the same number. */
export const kindOf = (id: string): number => placeOf(id).kind;

/** `tools` kind by kind. Tools that are not named keep the order they came in. */
export function byKind<T extends { id: string }>(tools: readonly T[]): T[] {
  return tools.toSorted((a, b) => {
    const [x, y] = [placeOf(a.id), placeOf(b.id)];
    return x.kind - y.kind || x.at - y.at;
  });
}

/** The tools of `row` that a line stands before: each first one of a kind but the very first. */
export function afterLine(row: readonly { id: string }[]): Set<string> {
  return new Set(
    row
      .filter(({ id }, i) => i > 0 && kindOf(id) !== kindOf(row[i - 1]?.id ?? id))
      .map(({ id }) => id),
  );
}
