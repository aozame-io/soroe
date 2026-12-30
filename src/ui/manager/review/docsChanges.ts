/**
 * What changed in the docs pages of a catalog built with `--review`: the build wrote the changed lines of
 * each MDX and Markdown page into the list (src/server/review/changedDocs.ts).
 */
import type { ComponentChildren, VNode } from '#preact';

import type { ChangedDoc } from '../../../shared/options/reviews';
import { refEntryOf } from '../sidebar/refs';
import { state } from '../state';
import { changedNow, NO_LIST } from './changedStories';

export type DocsDiffProps = {
  /** What `git diff` wrote for the page. */
  patch: string;
  /** More buttons for the bar over the lines. */
  actions?: ComponentChildren;
};

export type MadePageProps = {
  /** The id of the docs page. */
  id: string;
  /** The address of the catalog from before. */
  before: string;
};

type Drawers = {
  /** What a patch says of a written page. */
  patch: (props: DocsDiffProps) => VNode;
  /** The words, props and code of a page that Soroe makes, before and after. */
  madePage: (props: MadePageProps) => VNode;
};
let drawers: Drawers | undefined;
/** What draws the lines. Only the manager of a catalog with a list has it (./docsDiff.tsx). */
export const provideDocsDiff = (by: Drawers): void => {
  drawers = by;
};
export const drawDocsDiff = (props: DocsDiffProps): VNode | undefined => drawers?.patch(props);
export const drawMadePage = (props: MadePageProps): VNode | undefined => drawers?.madePage(props);
export const hasDocsDiff = (): boolean => drawers !== undefined;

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
