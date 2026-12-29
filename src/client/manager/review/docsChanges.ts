/**
 * What changed in the docs pages of a catalog built with `--review`: the build wrote the changed lines of
 * each MDX and Markdown page into the list (src/review/changedDocs.ts).
 */
import type { ComponentChildren, VNode } from '#preact';

import type { ChangedDoc } from '../../../options/reviews';
import { refEntryOf } from '../sidebar/refs';
import { state } from '../state';
import { changedNow, NO_LIST } from './changedStories';

export type DocsDiffProps = {
  /** What `git diff` wrote for the page. */
  patch: string;
  /** More buttons for the bar over the lines. */
  actions?: ComponentChildren;
};

type Draw = (props: DocsDiffProps) => VNode;
let draw: Draw | undefined;
/** What draws the lines. Only the manager of a catalog with a list has it (./docsDiff.tsx). */
export const provideDocsDiff = (by: Draw): void => {
  draw = by;
};
export const drawDocsDiff = (props: DocsDiffProps): VNode | undefined => draw?.(props);

/** What the comparison knows of the docs page on screen. */
export type DocsPage =
  | { kind: 'changed'; change: ChangedDoc }
  /** It has the same text as before. */
  | { kind: 'same'; since: string };

/** The page on screen is an MDX or Markdown file, not one that Soroe makes of the stories. */
export const isWritten = (): boolean =>
  /\.mdx?$/u.test(state.index.entries[state.selectedId ?? '']?.importPath ?? '');

/** Nothing for a story, a generated docs page, one of another catalog, and without a list. */
export function docsPage(): DocsPage | undefined {
  const id = state.selectedId;
  const list = changedNow();
  if (id === undefined || state.viewMode !== 'docs' || list === undefined || list === NO_LIST)
    return undefined;
  const change = list.docs.find((d) => d.status !== 'deleted' && d.id === id);
  if (change !== undefined) return { kind: 'changed', change };
  return refEntryOf(id) === undefined && isWritten()
    ? { kind: 'same', since: list.since }
    : undefined;
}

/** The number of lines that were added and removed. In each file, those before the first `@@` name it. */
export function countLines(patch: string): { added: number; removed: number } {
  const lines = patch.split(/^(?=diff --git )/mu).flatMap((file) => {
    const start = file.search(/^@@/mu);
    return start === -1 ? [] : file.slice(start).split('\n');
  });
  const count = (sign: string): number => lines.filter((line) => line.startsWith(sign)).length;
  return { added: count('+'), removed: count('-') };
}
