/**
 * Storybook's `<Canvas withToolbar>` (`parameters.docs.canvas.withToolbar`): buttons over a story of
 * a docs page that zoom it and render it anew, and a link that opens it alone in a new tab.
 */
import { external, reload, reset, zoomIn, zoomOut } from '#icons/drawings';

import { t, uiLang } from '../../i18n';
import { h } from '../docsParts';

import css from '../docs.module.css';

const SVG = 'http://www.w3.org/2000/svg';
const STEP = 1.25;

/** Sent to a story's place by "Reload story": the docs page mounts the story anew. */
export const REMOUNT = 'soroe:remount';

/** Renders the story from the start: a story in an iframe loads its page again. */
function remount(mount: HTMLElement): void {
  const frame = mount.querySelector('iframe');
  if (frame === null) mount.dispatchEvent(new Event(REMOUNT));
  else frame.contentWindow?.location.reload();
}

function drawing(d: string): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  Object.entries({
    width: '14',
    height: '14',
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '1.5',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
  }).forEach(([k, v]) => {
    svg.setAttribute(k, v);
  });
  const path = document.createElementNS(SVG, 'path');
  path.setAttribute('d', d);
  svg.append(path);
  return svg;
}

/** The bar for the story in `mount`. */
export function canvasToolbar(mount: HTMLElement, storyId: string): HTMLElement {
  let scale = 1;
  const zoom = (next: number): void => {
    scale = next;
    if (scale === 1) mount.style.removeProperty('zoom');
    else mount.style.setProperty('zoom', String(scale));
  };
  const button = (label: string, d: string, onClick: () => void): HTMLElement => {
    const el = h('button', { type: 'button', title: label, 'aria-label': label, ...uiLang() });
    el.append(drawing(d));
    el.addEventListener('click', onClick);
    return el;
  };
  const label = t('Open canvas in new tab');
  const open = h('a', {
    href: `iframe.html?viewMode=story&id=${encodeURIComponent(storyId)}`,
    target: '_blank',
    rel: 'noopener noreferrer',
    title: label,
    'aria-label': label,
    ...uiLang(),
  });
  open.append(drawing(external));
  return h(
    'div',
    { class: css['docs-toolbar'], role: 'toolbar', 'aria-label': t('Story tools'), ...uiLang() },
    button(t('Zoom in'), zoomIn, () => {
      zoom(scale * STEP);
    }),
    button(t('Zoom out'), zoomOut, () => {
      zoom(scale / STEP);
    }),
    button(t('Reset zoom'), reset, () => {
      zoom(1);
    }),
    button(t('Reload story'), reload, () => {
      remount(mount);
    }),
    open,
  );
}
