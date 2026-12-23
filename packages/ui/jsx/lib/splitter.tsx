/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useRef, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { lookOf, type LookProps } from '../look';
import { holdSplitter, type Split } from './splitAt';

import s from './splitter.module.css';

export type SplitterProps = Omit<LookProps, 'size'> & {
  /** What the handle resizes, for screen readers: `Sidebar`. */
  label: string;
  /** How much of the room the first part takes, in percent. */
  value: number;
  onChange: (value: number) => void;
  /** The least and the most the first part takes, in percent. */
  min?: number;
  max?: number;
  /** One part above the other. */
  vertical?: boolean;
  /** The first part: at the start, or at the top. */
  first: ReactNode;
  /** The second part, which takes the rest. */
  second: ReactNode;
};

/**
 * Two parts with a line between them that can be dragged: a list and what is chosen in it, an editor
 * and its preview. With the keys, the arrows move the line, Home and End go to the least and the
 * most. Give it a height where one part is above the other.
 */
export function Splitter({
  label,
  value,
  onChange,
  min = 10,
  max = 90,
  vertical = false,
  first,
  second,
  ...look
}: SplitterProps) {
  const now = Math.min(Math.max(value, min), max);
  const handleRef = useRef<HTMLDivElement>(null);
  // The listeners stay; they read what is drawn last
  const splitRef = useRef<Split & { onChange: SplitterProps['onChange'] }>(undefined);
  useEffect(() => {
    splitRef.current = { value: now, min, max, vertical, onChange };
  });
  useEffect(() => {
    const read = (): Split => splitRef.current ?? { value: 0, min: 0, max: 0, vertical: false };
    return handleRef.current === null
      ? undefined
      : holdSplitter(handleRef.current, read, (next) => splitRef.current?.onChange(next));
  }, []);
  return (
    <div {...lookOf(cx(s['splitter'], vertical && s['is-vertical']), look)}>
      <div className={s['part']} style={{ flexBasis: `${String(now)}%` }}>
        {first}
      </div>
      <div
        ref={handleRef}
        className={s['handle']}
        role="separator"
        tabIndex={0}
        aria-label={label}
        aria-orientation={vertical ? 'horizontal' : 'vertical'}
        aria-valuenow={now}
        aria-valuemin={min}
        aria-valuemax={max}
      />
      <div className={cx(s['part'], s['is-rest'])}>{second}</div>
    </div>
  );
}
