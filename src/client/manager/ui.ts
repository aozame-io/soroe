import { h, icon, mustFind } from './dom';
import { shortcutLabel } from './shortcuts';
import { previewSrc } from './urlParams';

export const app = mustFind('#app');
const brand = h('header', { class: 'soroe-brand' });

/** Brand in the sidebar header: `brandImage` replaces the mark and title, `brandUrl` the link. */
export function renderBrand(o: {
  title: string;
  url?: string | undefined;
  image?: string | undefined;
  target?: string | undefined;
}): void {
  const content =
    o.image === undefined
      ? [h('span', { class: 'soroe-logo-mark' }, '◆'), h('span', null, o.title)]
      : [h('img', { class: 'soroe-logo-image', src: o.image, alt: o.title })];
  brand.replaceChildren(
    h('a', { href: o.url ?? './', class: 'soroe-logo', target: o.target ?? null }, ...content),
  );
}
export const search = h('input', {
  class: 'soroe-search',
  type: 'search',
  placeholder: 'Find components',
  'aria-label': 'Search stories',
});
export const sidebarBody = h('nav', { class: 'soroe-sidebar-body', 'aria-label': 'Stories' });
export const iframe = h('iframe', {
  // Storybook's id: some addons look the canvas up by it.
  id: 'storybook-preview-iframe',
  class: 'soroe-iframe',
  title: 'Story preview',
  src: previewSrc(location.search),
});
export const frameWrap = h('div', { class: 'soroe-frame-wrap' }, iframe);
export const canvas = h('div', { class: 'soroe-canvas' }, frameWrap);
export const banner = h('div', { class: 'soroe-banner', hidden: true });
export const toolbar = h('div', { class: 'soroe-toolbar', role: 'toolbar' });
export const panelTabs = h('div', { class: 'soroe-tabs', role: 'tablist' });
/** Buttons after the tabs. Not in the tablist, which may only hold tabs. */
export const panelTools = h('div', { class: 'soroe-panel-tools' });
export const panelBody = h('div', { class: 'soroe-panel-body' });
export const resizer = h('div', { class: 'soroe-resizer', title: 'Drag to resize' });
/** Handle on the edge of the sidebar (./sidebarResizer.ts). */
export const sidebarResizer = h('div', {
  class: 'soroe-sidebar-resizer',
  role: 'separator',
  tabindex: 0,
  title: 'Drag or use ← → to resize',
  'aria-label': 'Sidebar resize handle',
  'aria-orientation': 'vertical',
  'aria-valuemin': 0,
});
const toast = h('div', { class: 'soroe-toast', role: 'status' });
export const panel = h(
  'section',
  { class: 'soroe-panel', 'aria-label': 'Addons', tabindex: -1 },
  h('div', { class: 'soroe-panel-bar' }, panelTabs, panelTools),
  panelBody,
);
export const main = h(
  'main',
  { class: 'soroe-main' },
  toolbar,
  h('div', { class: 'soroe-canvas-area' }, canvas, banner),
  resizer,
  panel,
);
export const sidebarHead = h('div', { class: 'soroe-sidebar-head' }, brand);
/** Search box, and the tag filter button next to it. */
export const searchRow = h(
  'div',
  { class: 'soroe-search-row' },
  h(
    'div',
    { class: 'soroe-search-wrap' },
    icon('search', 14),
    search,
    h('kbd', null, shortcutLabel('search')),
  ),
);
export const sidebar = h(
  'aside',
  { class: 'soroe-sidebar', 'aria-label': 'Sidebar', tabindex: -1 },
  sidebarHead,
  searchRow,
  sidebarBody,
);

app.append(sidebar, sidebarResizer, main, toast);

let toastTimer: ReturnType<typeof setTimeout> | undefined;

export function notify(text: string, ms = 1600): void {
  toast.textContent = text;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), ms);
}

export async function copy(text: string, message: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    notify(message);
  } catch {
    notify('Copy failed');
  }
}
