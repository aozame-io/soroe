/** Which sections of the grid page are closed, by title. A section that is new starts open. */
import { store } from '../store';

/** While something is searched, all that was found shows: sections closed meanwhile open again after it. */
let found: { query: string; closed: ReadonlySet<string> } = { query: '', closed: new Set() };
let kept: ReadonlySet<string> | undefined;

export function closedSections(query: string): ReadonlySet<string> {
  if (query === '') {
    kept ??= new Set(store.get('gridClosed'));
    return kept;
  }
  if (found.query !== query) found = { query, closed: new Set() };
  return found.closed;
}

export function foldSections(query: string, titles: readonly string[], close: boolean): void {
  const before = closedSections(query);
  const closed = close
    ? new Set([...before, ...titles])
    : new Set([...before].filter((title) => !titles.includes(title)));
  if (query === '') {
    kept = closed;
    store.set('gridClosed', [...closed]);
  } else found = { query, closed };
}
