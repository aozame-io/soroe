/** The rows of the sidebar tree, as Najimu's `Tree` puts them on the page. */
import { flush } from './dom';
import { $, $$ } from './managerBoot';

/** A story, a docs page or a test. Its id is in `data-item`. */
export const LEAF = '[role="treeitem"]:has(> a)';
/** A component or a group that is no section. */
export const BRANCH = '[role="treeitem"][aria-selected]:not(:has(> a))';
export const SECTION = '[role="treeitem"]:not([aria-selected])';
export const SELECTED = '[role="treeitem"][aria-selected="true"]';

/** What a press on the row of an entry reaches. */
export const link = (id: string): string => `[data-item="${id}"] > a`;

export const leafIds = (): string[] => $$(LEAF).map((row) => row.dataset['item'] ?? '');
export const branches = (): string[] => $$(BRANCH).map((row) => row.textContent);

/** The row that shows this text. */
export const rowOf = (label: string): HTMLElement => {
  const found = $$('.soroe-sidebar-body [role="treeitem"]').find(
    (row) => row.textContent.trim() === label,
  );
  if (found === undefined) throw new Error(`no row ${label}`);
  return found;
};

/** The button of the tag filter, and the panel it opens. */
export const FILTER_BUTTON = '.soroe-search-row [command="toggle-popover"]';
export const FILTER_PANEL = '.soroe-search-row [role="dialog"]';

/** Opens the panel of the tag filter. happy-dom has no popovers, so this tells what a browser would. */
export async function openFilters(): Promise<void> {
  const opens = Object.assign(new Event('beforetoggle'), { newState: 'open' });
  $(FILTER_PANEL).dispatchEvent(opens);
  await flush();
}
