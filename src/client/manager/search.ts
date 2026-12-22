import { t } from '../i18n';
import type { App } from './app';
import { debounce } from './dom';
import { closeNarrowSidebar } from './narrowSidebar';
import { sidebarData } from './sidebarData';
import { state } from './state';
import { loadTexts, textResults } from './textResults';
import { liveText, search, sidebarBody } from './ui';

import results from './textResults.module.css';
import tree from './tree.module.css';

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

/** The search box over the sidebar: filters while typing, Enter opens the first match, Escape clears. */
export function listenToSearch(app: App): void {
  search.addEventListener(
    'input',
    debounce(() => {
      state.query = search.value;
      app.renderSidebar();
      liveText.textContent = resultsText();
      if (state.query.trim() !== '') void showTexts(app);
    }, 60),
  );
  search.addEventListener('keydown', (e) => {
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
      search.value = '';
      state.query = '';
      app.renderSidebar();
      search.blur();
    }
  });
}
