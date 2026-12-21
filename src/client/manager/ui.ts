import { h, icon, mustFind } from './dom';
import { shortcutLabel } from './shortcuts';
import { previewSrc } from './urlParams';

export const app = mustFind('#app');
const brand = h('header', { class: 'wc-brand' });

/** Brand in the sidebar header: `brandImage` replaces the mark and title, `brandUrl` the link. */
export function renderBrand(o: {
  title: string;
  url?: string | undefined;
  image?: string | undefined;
  target?: string | undefined;
}): void {
  const content =
    o.image === undefined
      ? [h('span', { class: 'wc-logo-mark' }, '◆'), h('span', null, o.title)]
      : [h('img', { class: 'wc-logo-image', src: o.image, alt: o.title })];
  brand.replaceChildren(
    h('a', { href: o.url ?? './', class: 'wc-logo', target: o.target ?? null }, ...content),
  );
}
export const search = h('input', {
  class: 'wc-search',
  type: 'search',
  placeholder: 'Find components',
  'aria-label': 'Search stories',
});
export const sidebarBody = h('nav', { class: 'wc-sidebar-body', 'aria-label': 'Stories' });
export const iframe = h('iframe', {
  // Storybook's id: some addons look the canvas up by it.
  id: 'storybook-preview-iframe',
  class: 'wc-iframe',
  title: 'Story preview',
  src: previewSrc(location.search),
});
export const frameWrap = h('div', { class: 'wc-frame-wrap' }, iframe);
export const canvas = h('div', { class: 'wc-canvas' }, frameWrap);
export const banner = h('div', { class: 'wc-banner', hidden: true });
export const toolbar = h('div', { class: 'wc-toolbar', role: 'toolbar' });
export const panelTabs = h('div', { class: 'wc-tabs', role: 'tablist' });
export const panelBody = h('div', { class: 'wc-panel-body' });
export const resizer = h('div', { class: 'wc-resizer', title: 'Drag to resize' });
const toast = h('div', { class: 'wc-toast', role: 'status' });
export const panel = h(
  'section',
  { class: 'wc-panel', 'aria-label': 'Addons', tabindex: -1 },
  panelTabs,
  panelBody,
);
export const main = h(
  'main',
  { class: 'wc-main' },
  toolbar,
  h('div', { class: 'wc-canvas-area' }, canvas, banner),
  resizer,
  panel,
);
export const sidebarHead = h('div', { class: 'wc-sidebar-head' }, brand);
/** Search box, and the tag filter button next to it. */
export const searchRow = h(
  'div',
  { class: 'wc-search-row' },
  h(
    'div',
    { class: 'wc-search-wrap' },
    icon('search', 14),
    search,
    h('kbd', null, shortcutLabel('search')),
  ),
);
export const sidebar = h(
  'aside',
  { class: 'wc-sidebar', 'aria-label': 'Sidebar', tabindex: -1 },
  sidebarHead,
  searchRow,
  sidebarBody,
);

app.append(sidebar, main, toast);

export function notify(text: string): void {
  toast.textContent = text;
  toast.classList.add('is-visible');
  setTimeout(() => toast.classList.remove('is-visible'), 1600);
}

export async function copy(text: string, message: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    notify(message);
  } catch {
    notify('Copy failed');
  }
}
