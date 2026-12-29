/** The buttons of the bar under the slide. */
import { drawing, icon, tool } from '@soroe/soroe/ui';

import { t, type Text } from './texts';

const ICONS = {
  previous: 'M10 3 5 8l5 5',
  next: 'm6 3 5 5-5 5',
  page: 'M4 2.5h8v11H4zM6 5.5h4M6 8h4M6 10.5h2.5',
  slides: 'M2 3.5h12v8H2zM5.5 14h5M8 11.5V14',
  full: 'M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10',
  notes: 'M2.5 3h11v7.5H7L4 13v-2.5H2.5zM5 5.5h6M5 8h4',
};

export const button = (
  name: keyof typeof ICONS,
  label: Text,
  onClick: () => void,
): HTMLButtonElement =>
  tool({ title: t(label), 'aria-label': t(label), onClick }, icon(drawing(ICONS[name]), 'l'));

export function relabel(el: HTMLButtonElement, name: keyof typeof ICONS, label: Text): void {
  el.replaceChildren(icon(drawing(ICONS[name]), 'l'));
  el.title = t(label);
  el.setAttribute('aria-label', t(label));
}

/** The focus is on something that takes keys itself: a control of a story, a link, a field. */
export function onControl(e: Event, bar: HTMLElement): 'none' | 'ours' | 'theirs' {
  const target = e.composedPath()[0] ?? e.target;
  if (!(target instanceof Element)) return 'none';
  const control = target.closest(
    'input, textarea, select, button, a[href], summary, [tabindex], [contenteditable], [role]',
  );
  if (control === null || control === document.body) return 'none';
  return bar.contains(control) ? 'ours' : 'theirs';
}
