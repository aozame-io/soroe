/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import { Tree as Rows, type TreeProps as RowsProps } from '../tree';
import type { TreeItem } from '../treeNav';
import { useWords } from './context';
import { VisuallyHidden } from './layout';
import { LoadLine } from './loadParts';
import { loadState, type LoadProps } from './loadState';

export type TreeProps<T extends TreeItem = TreeItem> = RowsProps<T> &
  LoadProps & {
    /** What shows when there is no item, and nothing is loading or failed: `No files yet`. */
    empty?: ReactNode;
  };

/**
 * Things inside of things, such as folders. The arrows go through it: to the side they open and
 * close. For two levels that always show, a `NavList` with headings is easier. Thousands of items
 * are fine: those in sight come first, and the others right after.
 */
export function Tree<T extends TreeItem>(props: TreeProps<T>) {
  const { loading, error, onRetry, empty, ...rows } = props;
  const state = loadState(useWords(), { loading, error });
  const isNone = rows.items.length === 0;
  return (
    <>
      <Rows {...rows} aria-busy={state.busy} />
      <LoadLine state={state} onRetry={onRetry} block={isNone} />
      {isNone && state.said === null ? empty : null}
      <VisuallyHidden status>{state.said}</VisuallyHidden>
    </>
  );
}
