import { cx, h, type Attrs, type Child } from './dom';

import s from './tabs.module.css';

/** The row of tabs, for a view that draws the tabs in it with JSX (`Tab` in jsx/tabs.tsx). */
export const tabList = (attrs: Attrs, ...children: Child[]): HTMLElement =>
  h('div', { role: 'tablist', ...attrs, class: cx(s['tabs'], attrs['class']) }, ...children);
