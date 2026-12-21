/** Static layout of the manager. Built once; the render functions only replace the contents. */
import { h, icon, mustFind } from './dom';
import { shortcutLabel } from './shortcuts';
import { config } from './state';

export const app = mustFind('#app');
export const search = h('input', {
  class: 'wc-search',
  type: 'search',
  placeholder: 'Find components',
  'aria-label': 'Search stories',
});
export const sidebarBody = h('nav', { class: 'wc-sidebar-body', 'aria-label': 'Stories' });
export const iframe = h('iframe', {
  class: 'wc-iframe',
  title: 'Story preview',
  src: 'iframe.html',
});
export const frameWrap = h('div', { class: 'wc-frame-wrap' }, iframe);
export const canvas = h('div', { class: 'wc-canvas' }, frameWrap);
export const banner = h('div', { class: 'wc-banner', hidden: true });
export const toolbar = h('div', { class: 'wc-toolbar', role: 'toolbar' });
export const panelTabs = h('div', { class: 'wc-tabs', role: 'tablist' });
export const panelBody = h('div', { class: 'wc-panel-body' });
export const resizer = h('div', { class: 'wc-resizer', title: 'Drag to resize' });
const toast = h('div', { class: 'wc-toast', role: 'status' });
export const main = h(
  'main',
  { class: 'wc-main' },
  toolbar,
  h('div', { class: 'wc-canvas-area' }, canvas, banner),
  resizer,
  h('section', { class: 'wc-panel', 'aria-label': 'Addons' }, panelTabs, panelBody),
);

app.append(
  h(
    'aside',
    { class: 'wc-sidebar' },
    h(
      'header',
      { class: 'wc-brand' },
      h(
        'a',
        { href: './', class: 'wc-logo' },
        h('span', { class: 'wc-logo-mark' }, '◆'),
        h('span', null, config.title),
      ),
    ),
    h(
      'div',
      { class: 'wc-search-wrap' },
      icon('search', 14),
      search,
      h('kbd', null, shortcutLabel('search')),
    ),
    sidebarBody,
  ),
  main,
  toast,
);

function notify(text: string): void {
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
