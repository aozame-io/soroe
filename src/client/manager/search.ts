import type { App } from './app';
import { debounce } from './dom';
import { closeNarrowSidebar } from './narrowSidebar';
import { state } from './state';
import { search, sidebarBody } from './ui';

import tree from './tree.module.css';

/** The search box over the sidebar: filters while typing, Enter opens the first match, Escape clears. */
export function listenToSearch(app: App): void {
  search.addEventListener(
    'input',
    debounce(() => {
      state.query = search.value;
      app.renderSidebar();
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
