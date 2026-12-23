/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import type { Tone } from '../../src/badge';
import { cx } from '../../src/dom';
import { Icon, type IconLike } from '../icon';

import s from './timeline.module.css';

export type TimelineProps = {
  /** What the list is of, for screen readers: `History of the order`. */
  label: string;
  /** `TimelineItem`s, in the order they happened or will happen. */
  children: ReactNode;
};

/** What happened, one thing after the other, along a line: a history, the way of a parcel. */
export function Timeline({ label, children }: TimelineProps) {
  return (
    <ol className={s['timeline']} aria-label={label}>
      {children}
    </ol>
  );
}

export type TimelineItemProps = {
  /** What happened, in a few words. */
  title: ReactNode;
  /** When, as text: a `RelativeTime`, a date. */
  time?: ReactNode;
  /** In the dot on the line: `<CheckIcon />`. It says nothing by itself. */
  icon?: IconLike;
  /** The color of the dot. Never the only sign: the title says the same. */
  tone?: Tone;
  /** More about it, below the title. */
  children?: ReactNode;
};

/** One thing that happened, in a `Timeline`. */
export function TimelineItem({ title, time, icon, tone = 'neutral', children }: TimelineItemProps) {
  return (
    <li className={cx(s['item'], tone !== 'neutral' && s[`is-${tone}`])}>
      <span className={cx(s['dot'], icon !== undefined && s['has-icon'])} aria-hidden="true">
        {icon !== undefined && <Icon name={icon} size="s" />}
      </span>
      <div className={s['body']}>
        <div className={s['head']}>
          <strong className={s['title']}>{title}</strong>
          {time !== undefined && <span className={s['time']}>{time}</span>}
        </div>
        {children !== undefined && <div className={s['text']}>{children}</div>}
      </div>
    </li>
  );
}
