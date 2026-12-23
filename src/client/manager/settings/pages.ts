/**
 * Addon pages (`types.experimental_PAGE`): a page at `?path=<url>` shown instead of the canvas and
 * the panel, as in Storybook. Addons link to it with `api.navigate(url)`.
 */
import { errorBox, h, toggleClass } from '#ui';

import { t } from '../../i18n';
import type { App } from '../app';
import { applyLayout } from '../layout';
import { isNarrow } from '../narrow';
import type { Content, OwnView } from '../registry';
import { slot } from '../slot';
import { config, state } from '../state';
import { setPageHandler } from '../storybookApi';
import { app as root, pageOverCanvas } from '../ui';

import s from '../shell.module.css';

type Page = { id: string; title?: string; overCanvas?: boolean; render: () => Content | OwnView };

const pages = new Map<string, Page>();
const view = h('section', { class: s['page'], tabindex: -1 });
root.append(view);
const shown = slot(view);
const shownOverCanvas = slot(pageOverCanvas);

setPageHandler((id, page) => {
  pages.set(page.url, { id, render: page.render });
});

/**
 * A page of the UI itself (the settings pages, the review). One that is `overCanvas` keeps the toolbar,
 * and its `url` stands for all paths that begin with it.
 */
export function addPage(
  id: string,
  { url, title, overCanvas = false }: { url: string; title: string; overCanvas?: boolean },
  render: () => OwnView,
): void {
  pages.set(url, { id, title, overCanvas, render });
}

const pageAt = (path: string): Page | undefined =>
  pages.get(path) ??
  [...pages].find(([url, { overCanvas }]) => overCanvas === true && path.startsWith(url))?.[1];

export function isPage(url: string): boolean {
  return pageAt(url) !== undefined;
}

/** Shows the page of `state.page` (or the canvas again when unset). */
export function renderPage(): void {
  const page = state.page === undefined ? undefined : pageAt(state.page);
  const isOver = page?.overCanvas === true;
  toggleClass(root, s['is-page'], page !== undefined && !isOver);
  toggleClass(root, s['is-over-canvas'], isOver);
  view.ariaLabel = t('Page');
  pageOverCanvas.ariaLabel = view.ariaLabel;
  if (!isOver) shownOverCanvas.clear();
  if (page === undefined || isOver) shown.clear();
  if (page === undefined) return;
  const place = isOver ? shownOverCanvas : shown;
  document.title = `${page.title ?? page.id} · ${config.title}`;
  try {
    place.show(page.render());
  } catch (error) {
    console.error(`[soroe] page "${page.id}" failed to render`, error);
    place.show(errorBox(String(error)));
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
  const place = pageAt(url)?.overCanvas === true ? pageOverCanvas : view;
  if (!place.contains(document.activeElement)) place.focus({ preventScroll: true });
}
