import type { App } from './app';
import { debounce } from './dom';
import { state } from './state';
import { search, sidebarBody } from './ui';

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
        sidebarBody.querySelector<HTMLElement>('.soroe-leaf.is-story') ??
        sidebarBody.querySelector<HTMLElement>('.soroe-leaf');
      const id = first?.dataset['id'];
      if (id !== undefined) app.select(id);
    } else if (e.key === 'Escape') {
      search.value = '';
      state.query = '';
      app.renderSidebar();
      search.blur();
    }
  });
}
