/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import type { Tone } from '../src/badge';
import { cx } from '../src/dom';

import s from '../src/badge.module.css';

const toneClass = (tone: Tone): string | false | undefined => tone !== 'neutral' && s[`is-${tone}`];

export type BadgeProps = {
  /** What the color says. `neutral` says nothing: a count, a tag. */
  tone?: Tone;
  children: ReactNode;
};

/** A short word or a number in a pill: a state, a tag, a count. */
export function Badge({ tone = 'neutral', children }: BadgeProps) {
  return <span className={cx(s['badge'], toneClass(tone))}>{children}</span>;
}

/** A colored dot in front of text that says the same thing. Never the only sign of a state. */
export function Dot({ tone = 'neutral' }: { tone?: Tone }) {
  return <span className={cx(s['dot'], toneClass(tone))} aria-hidden="true" />;
}
