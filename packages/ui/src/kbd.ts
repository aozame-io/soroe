import { h } from './dom';

import s from './kbd.module.css';

/** A keyboard shortcut, next to what it does. */
export const kbd = (keys: string): HTMLElement => h('kbd', { class: s['kbd'] }, keys);
