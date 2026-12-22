import { t } from '../i18n';
import type { App } from './app';
import { debounce } from './dom';
import { closeNarrowSidebar } from './narrowSidebar';
import { sidebarData } from './sidebarData';
import { state } from './state';
import { liveText, search, sidebarBody } from './ui';

import tree from './tree.module.css';

/** The tree changes away from the search box, so a screen reader is told. */
function resultsText(): string {
  const { matches } = sidebarData();
  if (matches === null) return '';
  if (matches.size === 0) return t('No stories match your search.');
  return t(matches.size === 1 ? '{n} result' : '{n} results', { n: matches.size });
}

/** The search box over the sidebar: filters while typing, Enter opens the first match, Escape clears. */
export function listenToSearch(app: App): void {
  search.addEventListener(
    'input',
    debounce(() => {
      state.query = search.value;
      app.renderSidebar();
      liveText.textContent = resultsText();
    }, 60),
  );
  search.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      // Prefer a story over a docs page. A selector list matches in document order, so query twice.
      const first =
        sidebarBody.querySelector<HTMLElement>(`.${tree['leaf']}[data-nodetype="story"]`) ??
        sidebarBody.querySelector<HTMLElement>(`.${tree['leaf']}`);
      const id = first?.dataset['id'];
      if (id === undefined) return;
      app.select(id);
      closeNarrowSidebar(app);
    } else if (e.key === 'Escape') {
      search.value = '';
      state.query = '';
      app.renderSidebar();
      search.blur();
    }
  });
}
