/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ArrowDownIcon, ArrowUpIcon, MinusIcon, type Icon as Drawing } from '#icons';
import type { ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Icon } from '../icon';

import s from './stat.module.css';

export type StatTrend = 'up' | 'down' | 'flat';

const ARROWS: Record<StatTrend, Drawing> = {
  up: ArrowUpIcon,
  down: ArrowDownIcon,
  flat: MinusIcon,
};

export type StatProps = {
  /** What the number is: `Orders today`. */
  label: ReactNode;
  /** The number, already in the form of the reader's country: `1,204`, `¥3,400`. */
  value: ReactNode;
  /** How it changed, in words that say the direction themselves: `12% more than last week`. */
  change?: ReactNode;
  /** An arrow in front of `change`. It is not read: the words say it. */
  trend?: StatTrend;
  /** Whether the change is good or bad. Up is not always good, so it is yours to say. */
  tone?: 'neutral' | 'success' | 'danger';
  /** Small, below everything: where the number comes from, or when. */
  hint?: ReactNode;
  /** For its place on the page. */
  className?: string | undefined;
};

/** One number that matters, with its name and how it changed: for the top of a dashboard. */
export function Stat({
  label,
  value,
  change,
  trend,
  tone = 'neutral',
  hint,
  className,
}: StatProps) {
  return (
    <div className={cx(s['stat'], className)}>
      <div className={s['label']}>{label}</div>
      <div className={s['value']}>{value}</div>
      {change !== undefined && (
        <div className={cx(s['change'], tone !== 'neutral' && s[`is-${tone}`])}>
          {trend !== undefined && <Icon name={ARROWS[trend]} size="s" />}
          {change}
        </div>
      )}
      {hint !== undefined && <div className={s['hint']}>{hint}</div>}
    </div>
  );
}
