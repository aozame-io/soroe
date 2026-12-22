import { h, type Child } from '../src';

import s from './layout.module.css';

/** Shows variants next to each other. */
export const row = (...children: Child[]): HTMLElement =>
  h('div', { class: s['row'] }, ...children);
