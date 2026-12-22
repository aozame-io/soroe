import { cx, h, type Child } from './dom';

import s from './badge.module.css';

/** What a color says. `neutral` says nothing: a count, a tag. */
export type Tone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';
export const TONES: readonly Tone[] = ['neutral', 'accent', 'success', 'warning', 'danger'];

const tone = (t: Tone): string | false | undefined => t !== 'neutral' && s[`is-${t}`];

/** A short word or a number in a pill: a state, a tag, a count. */
export function badge(label: Child, t: Tone = 'neutral'): HTMLElement {
  return h('span', { class: cx(s['badge'], tone(t)) }, label);
}

/** A colored dot in front of text that says the same thing. Never the only sign of a state. */
export function dot(t: Tone = 'neutral'): HTMLElement {
  return h('span', { class: cx(s['dot'], tone(t)), 'aria-hidden': 'true' });
}
