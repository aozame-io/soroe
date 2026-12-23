/** The buttons of the bar under the slide. */
import { t, type Text } from './texts';

import css from './deck.module.css';

const cls = (name: string): string => css[name] ?? '';

const ICONS = {
  previous: 'M10 3 5 8l5 5',
  next: 'm6 3 5 5-5 5',
  page: 'M4 2.5h8v11H4zM6 5.5h4M6 8h4M6 10.5h2.5',
  slides: 'M2 3.5h12v8H2zM5.5 14h5M8 11.5V14',
  full: 'M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10',
  notes: 'M2.5 3h11v7.5H7L4 13v-2.5H2.5zM5 5.5h6M5 8h4',
};

function icon(name: keyof typeof ICONS): SVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const el = document.createElementNS(ns, 'svg');
  for (const [k, v] of Object.entries({
    viewBox: '0 0 16 16',
    width: '16',
    height: '16',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '1.5',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
  }))
    el.setAttribute(k, v);
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', ICONS[name]);
  el.append(path);
  return el;
}

export function button(
  name: keyof typeof ICONS,
  label: Text,
  onClick: () => void,
): HTMLButtonElement {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = cls('button');
  el.append(icon(name));
  el.title = t(label);
  el.setAttribute('aria-label', t(label));
  el.addEventListener('click', onClick);
  return el;
}

export function relabel(el: HTMLButtonElement, name: keyof typeof ICONS, label: Text): void {
  el.replaceChildren(icon(name));
  el.title = t(label);
  el.setAttribute('aria-label', t(label));
}
