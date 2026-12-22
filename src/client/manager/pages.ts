/**
 * Addon pages (`types.experimental_PAGE`): a page at `?path=<url>` shown instead of the canvas and
 * the panel, as in Storybook. Addons link to it with `api.navigate(url)`.
 */
import { errorBox, h, toggleClass } from '#ui';

import { t } from '../i18n';
import type { App } from './app';
import { applyLayout } from './layout';
import { isNarrow } from './narrow';
import type { Content, OwnView } from './registry';
import { slot } from './slot';
import { config, state } from './state';
import { setPageHandler } from './storybookApi';
import { app as root } from './ui';

import s from './shell.module.css';

type Page = { id: string; title?: string; render: () => Content | OwnView };

const pages = new Map<string, Page>();
const view = h('section', { class: s['page'], tabindex: -1 });
root.append(view);
const shown = slot(view);

setPageHandler((id, page) => {
  pages.set(page.url, { id, render: page.render });
});

/** A page of the UI itself (the settings pages, the review). */
export function addPage(
  id: string,
  { url, title }: { url: string; title: string },
  render: () => OwnView,
): void {
  pages.set(url, { id, title, render });
}

export function isPage(url: string): boolean {
  return pages.has(url);
}

/** Shows the page of `state.page` (or the canvas again when unset). */
export function renderPage(): void {
  const page = state.page === undefined ? undefined : pages.get(state.page);
  toggleClass(root, s['is-page'], page !== undefined);
  view.ariaLabel = t('Page');
  if (page === undefined) {
    shown.clear();
    return;
  }
  document.title = `${page.title ?? page.id} · ${config.title}`;
  try {
    shown.show(page.render());
  } catch (error) {
    console.error(`[soroe] page "${page.id}" failed to render`, error);
    shown.show(errorBox(String(error)));
  }
}

export function showPage(app: App, url: string): void {
  state.page = url;
  // It would lie over the page
  if (isNarrow()) state.sidebarOpen = false;
  renderPage();
  app.renderSidebar();
  applyLayout(app);
  // Not when it was opened from the page itself, such as with its tabs
  if (!view.contains(document.activeElement)) view.focus();
}
