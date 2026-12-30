/**
 * The limits of what story files and docs pages say of themselves (docs/DATA.md). Texts that are too
 * long are cut here, where the file and the export are known, and not in the browser, where nobody
 * who can change the file would see it.
 */
import { ShownDescription, ShownTitle, StoryId } from '../../shared/model/names';
import { at, note, noting } from '../../shared/model/notes';
import { read } from '../../shared/model/read';
import type { IndexEntry } from '../../shared/types';

/** The Markdown of a description, at the place that is being checked. */
export const shownMarkdown = (source: string | undefined): string | undefined =>
  source === undefined ? undefined : at('description', () => read(ShownDescription, source));

const shown = (part: string, value: string): string =>
  at(part, () => read(ShownTitle, value)) ?? value;

/** Cuts an entry's title and name. Its id stays as it is, so links to it keep working. */
function cutEntry(entry: IndexEntry): IndexEntry {
  const { id, title, name, parentName, exportName } = entry;
  // The catalog reads its index with the same model, and would leave the entry out without a word
  if (read(StoryId, id) === undefined)
    note(
      `has an entry that is not shown: its id has ${String(id.length)} characters, at most 1000 are allowed`,
    );
  const cut = {
    ...entry,
    title: shown('title', title),
    name: at(exportName, () => shown('name', name)),
  };
  // The parent's own entry has told of its name
  return parentName === undefined
    ? cut
    : { ...cut, parentName: noting(() => shown('name', parentName)).result };
}

/** The entries within the limits, and what was cut, by file. Stories of one title tell it once. */
export function shownEntries(entries: readonly IndexEntry[]): {
  entries: IndexEntry[];
  notes: string[];
} {
  const told = new Set<string>();
  const cut = entries.map((entry) => {
    const { result, notes } = noting(() => cutEntry(entry));
    notes.forEach((text) => {
      told.add(`${entry.importPath.replace(/^\.\//u, '')}: ${text}`);
    });
    return result;
  });
  return { entries: cut, notes: [...told] };
}
