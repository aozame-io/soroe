import { h, type Child } from '@soroe/ui';

import s from '../../stories/layout.module.css';

/** Shows variants next to each other. */
export const row = (...children: Child[]): HTMLElement =>
  h('div', { class: s['row'] }, ...children);
