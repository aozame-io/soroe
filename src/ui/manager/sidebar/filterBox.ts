/**
 * The box over the sidebar: leaves only the components whose name, or whose group's name, has the
 * typed words. The rest (stories, docs pages, descriptions) is found in ../search/searchWindow.tsx.
 */
import { t } from '../../common/i18n';
import type { App } from '../app';
import { debounce } from '../dom';
import { openSearch } from '../search/openSearch';
import { state } from '../state';
import { clearFilter, filterBox, liveText, searchButton, sidebarBody } from '../ui';
import { closeNarrowSidebar } from './narrowSidebar';
import { sidebarData } from './sidebarData';

import tree from './tree.module.css';

/** The tree changes away from the box, so a screen reader is told. */
function resultText(): string {
  const { matches, index } = sidebarData();
  if (matches === null) return '';
  const n = new Set([...matches].map((id) => index.entries[id]?.title)).size;
  if (n === 0) return t('No component has this name.');
  return t(n === 1 ? '{n} result' : '{n} results', { n });
}

/** The two ways to find something: the button of the search, and the box. It filters while typing, Enter opens the first story left, Escape clears. */
export function listenToFilter(app: App): void {
  const filter = (): void => {
    state.query = filterBox.value;
    app.renderSidebar();
    liveText.textContent = resultText();
  };
  const clear = (): void => {
    filterBox.value = '';
    filter();
  };
  searchButton.addEventListener('click', () => openSearch(app));
  filterBox.addEventListener('input', debounce(filter, 60));
  filterBox.addEventListener('keydown', (e) => {
    // The Enter and Escape of an input method are about the word that is being written
    if (e.isComposing) return;
    if (e.key === 'Escape') {
      clear();
      filterBox.blur();
    } else if (e.key === 'Enter') {
      // Prefer a story over a docs page. A selector list matches in document order, so query twice.
      const first =
        sidebarBody.querySelector<HTMLElement>(`.${tree['leaf']}[data-nodetype="story"]`) ??
        sidebarBody.querySelector<HTMLElement>(`.${tree['leaf']}`);
      const id = first?.dataset['id'];
      if (id === undefined) return;
      app.select(id);
      closeNarrowSidebar(app);
    }
  });
  // The pointer's way to what Escape does. The box keeps the focus, to type the next name.
  clearFilter.addEventListener('click', () => {
    clear();
    filterBox.focus();
  });
}
