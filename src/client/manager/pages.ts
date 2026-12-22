/**
 * Addon pages (`types.experimental_PAGE`): a page at `?path=<url>` shown instead of the canvas and
 * the panel, as in Storybook. Addons link to it with `api.navigate(url)`.
 */
import { t } from '../i18n';
import type { App } from './app';
import { h } from './dom';
import { state } from './state';
import { setPageHandler, type Addon_PageType, types } from './storybookApi';
import { app as root } from './ui';

const pages = new Map<string, Addon_PageType & { id: string }>();
const view = h('section', { class: 'soroe-page', tabindex: -1 });
root.append(view);

setPageHandler((id, page) => {
  pages.set(page.url, { ...page, id });
});

/** A page of the UI itself (the settings pages). */
export function addPage(id: string, url: string, title: string, render: () => Node): void {
  pages.set(url, { type: types.experimental_PAGE, id, url, title, render });
}

export function isPage(url: string): boolean {
  return pages.has(url);
}

/** Shows the page of `state.page` (or the canvas again when unset). */
export function renderPage(): void {
  const page = state.page === undefined ? undefined : pages.get(state.page);
  root.classList.toggle('is-page', page !== undefined);
  view.ariaLabel = t('Page');
  if (page === undefined) {
    view.replaceChildren();
    return;
  }
  try {
    view.replaceChildren(page.render() ?? '');
  } catch (error) {
    console.error(`[soroe] page "${page.id}" failed to render`, error);
    view.replaceChildren(h('pre', { class: 'soroe-error' }, String(error)));
  }
}

export function showPage(app: App, url: string): void {
  state.page = url;
  renderPage();
  app.renderSidebar();
}
