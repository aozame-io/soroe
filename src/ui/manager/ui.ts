import { button, h, hasClass, iconButton, kbd, tabList, textField, toggleClass } from '#ui';

import { LOGO_MARK } from '../../shared/options/logo';
import { t } from '../common/i18n';
import { icon } from '../common/icons';
import { mustFind } from './dom';
import { shortcutLabel } from './settings/shortcuts';
import { previewSrc } from './urlParams';

import c from './review/compare.module.css';
import s from './shell.module.css';
import side from './sidebar/sidebar.module.css';

export const app = mustFind('#app');
toggleClass(app, s['app'], true);
const brand = h('header', { class: side['brand'] });

function logoMark(): HTMLElement {
  const mark = h('span', { class: side['logo-mark'] });
  mark.innerHTML = LOGO_MARK;
  return mark;
}

/**
 * Brand in the sidebar header: `brandImage` replaces the mark and title, `brandUrl` the link.
 * The title also shows on hover, as a narrow sidebar has only the mark.
 */
export function renderBrand(o: {
  title: string;
  url?: string | undefined;
  image?: string | undefined;
  target?: string | undefined;
}): void {
  const content =
    o.image === undefined
      ? [logoMark(), h('span', { class: side['logo-title'] }, o.title)]
      : [h('img', { class: side['logo-image'], src: o.image, alt: o.title })];
  brand.replaceChildren(
    h(
      'a',
      { href: o.url ?? './', class: side['logo'], target: o.target ?? null, title: o.title },
      ...content,
    ),
  );
}
/** Leaves the components with these words in the sidebar (./sidebar/filterBox.ts). */
export const filterBox = textField({ class: side['search'], type: 'search' });
/** Empties the box. Only there once something is typed (sidebar.module.css). */
export const clearFilter = iconButton({
  icon: icon('close'),
  label: t('Clear filter'),
  size: 's',
  class: side['search-clear'],
});
export const sidebarBody = h('nav', { class: side['sidebar-body'] });
export const iframe = h('iframe', {
  // Storybook's id: some addons look the canvas up by it.
  id: 'storybook-preview-iframe',
  class: s['iframe'],
  src: previewSrc(location.search),
});
let isBlank = true;
/** A frame of the canvas that never comes: it went to another page meanwhile, or is on another origin. */
const PAINT_MS = 1000;

/** Calls back once the page in the canvas is on the screen: it says that it is drawn before that. */
function whenPainted(done: () => void): void {
  setTimeout(done, PAINT_MS);
  try {
    // No frame runs while the preview holds its painting (../preview/steady.ts). The one after the first has it
    const frame = iframe.contentWindow;
    frame?.requestAnimationFrame(() => {
      frame.requestAnimationFrame(done);
    });
  } catch {
    done(); // a composed catalog's page on another origin
  }
}

/**
 * Until the canvas has drawn something, it has the color of a page in the UI's theme, or of this very
 * entry (canvas/firstCanvas.ts). It keeps that until the first story is painted: the color behind the
 * stories would flash in between.
 */
export function setCanvasLoading(loading: boolean): void {
  isBlank = loading;
  if (loading) {
    toggleClass(iframe, s['is-loading'], true);
    return;
  }
  if (!hasClass(iframe, s['is-loading'])) return;
  whenPainted(() => {
    if (isBlank) return;
    toggleClass(iframe, s['is-loading'], false);
    document.documentElement.style.removeProperty('--first-ground');
  });
}
/** Nothing was drawn in the canvas yet. */
export const isCanvasBlank = (): boolean => isBlank;
setCanvasLoading(true);
/** Over the canvas while comparing: the story before the change, and the slider (./compare.ts). */
export const compareLayer = h('div', { class: c['layer'], hidden: true });
export const compareBar = h('div', { class: c['bar'], role: 'group', hidden: true });
export const frameWrap = h('div', { class: s['frame-wrap'] }, iframe, compareLayer);
/** The handles around the preview while it has a fixed size (./viewportFrame.tsx draws them). */
export const viewportHandles = h('div', { class: s['viewport-handles'] });
/** The device drawn around the preview (./deviceFrameArt.tsx), behind it. */
export const deviceArt = h('div', { class: s['device-art'] });
/** What is turned when the device is seen from another side. */
export const turnBox = h('div', { class: s['turn-box'] }, deviceArt, frameWrap);
export const frameBox = h('div', { class: s['frame-box'] }, turnBox, viewportHandles);
export const canvas = h('div', { class: s['canvas'] }, frameBox);
/** Over the canvas while it is waited for (./canvas/canvasLoading.ts). */
export const canvasSign = h('div', { class: s['canvas-sign'] });
/** The size fields above the canvas (./viewportFrame.tsx draws them). */
export const viewportBar = h('div');
export const banner = h('div', { class: s['banner'], role: 'alert', hidden: true });
export const toolbar = h('div', { class: s['toolbar'], role: 'toolbar' });
export const panelTabs = tabList({ class: s['panel-tabs'] });
/** Buttons after the tabs. Not in the tablist, which may only hold tabs. */
export const panelTools = h('div', { class: s['panel-tools'] });
/** The row of the tabs and the buttons. */
export const panelBar = h('div', { class: s['panel-bar'] }, panelTabs, panelTools);
/** The one panel all the tabs show their content in (`aria-controls` of each tab). */
export const PANEL_BODY_ID = 'soroe-panel-body';
/** The id of a panel's tab: the panel body names it as its label. */
export const tabId = (panel: string): string => `soroe-panel-tab-${panel}`;
export const panelBody = h('div', { class: s['panel-body'], id: PANEL_BODY_ID });
export const resizer = h('div', { class: s['resizer'], role: 'separator', tabindex: 0 });
/** Handle on the edge of the sidebar (./sidebarResizer.ts). */
export const sidebarResizer = h('div', {
  class: s['sidebar-resizer'],
  role: 'separator',
  tabindex: 0,
  'aria-orientation': 'vertical',
  'aria-valuemin': 0,
});
/** On the edge of the window while the sidebar is hidden and no toolbar button can bring it back. */
export const showSidebar = h(
  'button',
  { type: 'button', class: s['show-sidebar'], hidden: true },
  icon('chevron', 'l'),
);
/** Says what changed on the screen, for screen readers only. */
export const liveText = h('div', { class: s['live'], role: 'status' });
const toast = h('div', { class: s['toast'], role: 'status' });
export const panel = h('section', { class: s['panel'], tabindex: -1 }, panelBar, panelBody);
/** A page shown instead of the canvas, under the toolbar (./pages.ts). */
export const pageOverCanvas = h('section', { class: s['over-canvas'], tabindex: -1 });
/** Where a page that takes the place of the canvas and the toolbar is shown (settings/pages.ts). */
export const pageView = h('section', { class: s['page'], tabindex: -1 });
/** Above the canvas: the bars of a comparison, of the viewport and of an addon that draws on the canvas. */
export const canvasBars = h('div', { class: s['canvas-bars'] }, compareBar, viewportBar);
export const main = h(
  'main',
  { class: s['main'] },
  toolbar,
  h('div', { class: s['canvas-area'] }, canvasBars, canvas, canvasSign, pageOverCanvas, banner),
  resizer,
  panel,
);
/** In a narrow window (./bottomBar.tsx draws it). */
export const bottomBar = h('section', { class: s['bottom-bar'] });
export const sidebarHead = h('div', { class: side['sidebar-head'] }, brand);
const searchLabel = h('span');
const searchKeys = kbd(shortcutLabel('search'));
searchKeys.ariaHidden = 'true';
/** Opens the search (./search/searchWindow.tsx). A button, so that only one box here is typed in. */
export const searchButton = button(
  { emphasis: 'quiet', class: side['open-search'], 'aria-haspopup': 'dialog' },
  icon('search'),
  searchLabel,
  searchKeys,
);
/** The filter by name, and the button of the tag filter next to it. */
export const searchRow = h(
  'div',
  { class: side['search-row'] },
  h('div', { class: side['search-wrap'] }, filterBox, clearFilter),
);
export const sidebar = h(
  'aside',
  { class: s['sidebar'], tabindex: -1 },
  sidebarHead,
  searchButton,
  searchRow,
  sidebarBody,
);

app.append(sidebar, sidebarResizer, showSidebar, main, bottomBar, toast, liveText);

export const showSidebarLabel = (): string =>
  `${t('Show sidebar')} [${shortcutLabel('toggleNav')}]`;

/** The texts of these elements. They exist before the UI's language is known, so boot sets them. */
export function labelUi(): void {
  searchLabel.textContent = t('Search');
  filterBox.placeholder = t('Filter components');
  filterBox.ariaLabel = filterBox.placeholder;
  clearFilter.title = t('Clear filter');
  clearFilter.ariaLabel = clearFilter.title;
  sidebarBody.ariaLabel = t('Stories');
  iframe.title = t('Story preview');
  compareBar.ariaLabel = t('Compare before and after');
  resizer.title = t('Drag or use the arrow keys to resize');
  resizer.ariaLabel = t('Addon panel resize handle');
  sidebarResizer.title = t('Drag or use ← → to resize');
  sidebarResizer.ariaLabel = t('Sidebar resize handle');
  panel.ariaLabel = t('Addons');
  panelTabs.ariaLabel = t('Addons');
  toolbar.ariaLabel = t('Toolbar');
  sidebar.ariaLabel = t('Sidebar');
  bottomBar.ariaLabel = t('Navigation');
  showSidebar.title = showSidebarLabel();
  showSidebar.ariaLabel = showSidebar.title;
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;

const READ_MS = 100;

/** Shows `text` for a moment, `ms` at least: a longer text stays longer, as it takes longer to read. */
export function notify(text: string, ms = 1600): void {
  toast.textContent = text;
  toggleClass(toast, s['is-visible'], true);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(
    () => toggleClass(toast, s['is-visible'], false),
    Math.max(ms, text.length * READ_MS),
  );
}

export async function copy(text: string, message: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    notify(message);
  } catch {
    notify(t('Copy failed'));
  }
}
