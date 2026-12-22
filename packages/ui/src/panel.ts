/** The parts of a panel below the canvas: its bar, and a list of what happened. Addons draw theirs with these too. */
import { h, type Child } from './dom';

import s from './panel.module.css';

/** The bar at the top of a panel, which stays while the panel scrolls: what is shown, then its actions. */
export const panelHead = (...children: Child[]): HTMLElement =>
  h('div', { class: s['head'] }, ...children);

/** Lines of what happened (calls, messages, events), each an `<li>`. */
export const log = (...lines: Child[]): HTMLElement => h('ul', { class: s['log'] }, ...lines);

export const logName = (...children: Child[]): HTMLElement =>
  h('span', { class: s['log-name'] }, ...children);

/** The text of a line as it was given, with its line breaks. */
export const logText = (...children: Child[]): HTMLElement =>
  h('code', { class: s['log-text'] }, ...children);
