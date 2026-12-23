import { t } from '../../i18n';
import type { App } from '../app';
import { debounce } from '../dom';
import { closeNarrowSidebar } from '../sidebar/narrowSidebar';
import { sidebarData } from '../sidebar/sidebarData';
import { state } from '../state';
import { clearSearch, liveText, search, sidebarBody } from '../ui';
import { closeRecent, openRecent, RECENT_ACTIVE, stepRecent } from './recent';
import { loadTexts, textResults } from './textResults';

import tree from '../sidebar/tree.module.css';
import results from './textResults.module.css';

/** The tree changes away from the search box, so a screen reader is told. */
function resultsText(): string {
  const { matches, index } = sidebarData();
  const texts = textResults(index);
  if (matches === null || texts === undefined || texts.loading) return '';
  const n = matches.size + texts.total;
  if (n === 0) return t('No stories match your search.');
  return t(n === 1 ? '{n} result' : '{n} results', { n });
}

/** The names are found at once. What is in the texts follows, the first time when they are loaded. */
async function showTexts(app: App): Promise<void> {
  if (textResults(sidebarData().index)?.loading !== true) return;
  await loadTexts();
  app.renderSidebar();
  liveText.textContent = resultsText();
}

const active = (): HTMLElement | null => document.querySelector<HTMLElement>(`#${RECENT_ACTIVE}`);

/** The arrow keys walk the list of what was opened last, and Enter picks, while the focus stays in the box. */
function onRecentKey(app: App, e: KeyboardEvent): boolean {
  if (e.key === 'Enter') {
    const picked = active();
    picked?.click();
    return picked !== null;
  }
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return false;
  if (!stepRecent(e.key === 'ArrowDown' ? 1 : -1)) return false;
  e.preventDefault();
  app.renderSidebar();
  search.setAttribute('aria-activedescendant', RECENT_ACTIVE);
  active()?.scrollIntoView({ block: 'nearest' });
  return true;
}

/** The search box over the sidebar: filters while typing, Enter opens the first match, Escape clears. */
export function listenToSearch(app: App): void {
  const clear = (): void => {
    search.value = '';
    state.query = '';
    app.renderSidebar();
    liveText.textContent = '';
  };
  search.addEventListener(
    'input',
    debounce(() => {
      state.query = search.value;
      app.renderSidebar();
      if (active() === null) search.removeAttribute('aria-activedescendant');
      liveText.textContent = resultsText();
      if (state.query.trim() !== '') void showTexts(app);
    }, 60),
  );
  search.addEventListener('keydown', (e) => {
    if (onRecentKey(app, e)) return;
    if (e.key === 'Enter') {
      // Prefer a story over a docs page. A selector list matches in document order, so query twice.
      const first =
        sidebarBody.querySelector<HTMLElement>(`.${tree['leaf']}[data-nodetype="story"]`) ??
        sidebarBody.querySelector<HTMLElement>(`.${tree['leaf']}`);
      const id = first?.dataset['id'];
      if (id === undefined) {
        sidebarBody.querySelector<HTMLElement>(`.${results['result']}`)?.click();
        return;
      }
      app.select(id);
      closeNarrowSidebar(app);
    } else if (e.key === 'Escape') {
      clear();
      search.blur();
    }
  });
  // Focused and empty, the box shows what was opened last in place of the tree (belowTree.ts)
  search.addEventListener('focus', () => {
    if (openRecent()) app.renderSidebar();
  });
  // A press on that list must not take the focus from the box: the list is there while the box has it
  sidebarBody.addEventListener('mousedown', (e) => {
    if (
      e.target instanceof Element &&
      e.target.closest('[aria-labelledby="soroe-recent"]') !== null
    )
      e.preventDefault();
  });
  search.addEventListener('blur', () => {
    if (closeRecent()) app.renderSidebar();
    search.removeAttribute('aria-activedescendant');
  });
  // The pointer's way to what Escape does. The box keeps the focus, to type the next search.
  clearSearch.addEventListener('click', () => {
    clear();
    search.focus();
  });
}
