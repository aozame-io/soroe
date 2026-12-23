/**
 * Storybook's `<Canvas withToolbar>` (`parameters.docs.canvas.withToolbar`): buttons over a story of
 * a docs page that zoom it, and a link that opens it alone in a new tab.
 */
import { external, reset, zoomIn, zoomOut } from '#icons/drawings';

import { t, uiLang } from '../../i18n';
import { h } from '../docsParts';

import css from '../docs.module.css';

const SVG = 'http://www.w3.org/2000/svg';
const STEP = 1.25;

function drawing(d: string): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  for (const [k, v] of Object.entries({
    width: '14',
    height: '14',
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '1.5',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
  }))
    svg.setAttribute(k, v);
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
    open,
  );
}
