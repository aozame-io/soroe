/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useMemo } from '#jsx';

import type { TreeItem } from '../treeNav';
import { useWords } from './context';
import { loadState } from './loadState';
import { isBusy, isShown } from './moreParts';

type Note = { id: string; title: string; item: TreeItem };

/** The items on the screen that are open and have something to say. */
function notesIn(items: readonly TreeItem[], open: ReadonlySet<string>): Note[] {
  return items.flatMap((item) => {
    const { id, title, children } = item;
    if (children === undefined || !open.has(id)) return [];
    const inside = notesIn(children, open);
    return isShown(item.error) || isBusy(item) ? [{ id, title, item }, ...inside] : inside;
  });
}

export type FolderNotesProps = { items: readonly TreeItem[]; expanded: readonly string[] };

/** The same words for the `status` of the tree, each with the name of its item. */
export function FolderNotes({ items, expanded }: FolderNotesProps) {
  const words = useWords();
  const notes = useMemo(() => notesIn(items, new Set(expanded)), [items, expanded]);
  return (
    // Only the one that changed is read, not again those that failed before
    <span aria-atomic="false">
      {notes.map(({ id, title, item }) => (
        <span key={id}>
          {title}: {loadState(words, item).said}{' '}
        </span>
      ))}
    </span>
  );
}
