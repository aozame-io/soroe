import { cx, h, type Attrs, type Child } from './dom';

import s from './button.module.css';

/** A button with a label: the action of a panel, a dialog or an empty state. An icon goes before the label. */
export const button = (attrs: Attrs, ...content: Child[]): HTMLButtonElement =>
  h('button', { type: 'button', ...attrs, class: cx(s['btn'], attrs['class']) }, ...content);
