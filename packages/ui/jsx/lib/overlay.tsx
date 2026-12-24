/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useId, useRef, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Button, IconButton } from '../button';
import type { IconLike } from '../icon';
import { AUTO, holdPopover, MANUAL } from './popup';
import { holdTooltip } from './tooltip';

import m from '../../src/motion.module.css';
import s from './overlay.module.css';

export type TooltipProps = {
  /** A few words more. Nothing that the user has to know: touch screens may not show it. */
  text: ReactNode;
  /** Draws the control: `(control) => <Button {...control}>Save</Button>`. */
  children: (control: { 'aria-describedby': string }) => ReactNode;
};

/**
 * Words that show while the pointer or the focus is on a control. The pointer can go on to them, and
 * Escape takes them away. An `IconButton` has its name as a tooltip without this.
 */
export function Tooltip({ text, children }: TooltipProps) {
  const id = useId();
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => (ref.current === null ? undefined : holdTooltip(ref.current)), []);
  return (
    <span ref={ref} className={s['anchor']}>
      {children({ 'aria-describedby': id })}
      <span {...MANUAL} className={cx(s['tooltip'], m['pops'])} id={id} role="tooltip">
        {text}
      </span>
    </span>
  );
}

export type HoverCardProps = {
  /**
   * A preview of what the link leads to: a person, a page. Nothing that is only here, and nothing to
   * press: a touch screen does not show it, and a screen reader goes on to the link.
   */
  card: ReactNode;
  /** The side of the link that the card lines up with. */
  align?: 'start' | 'center' | 'end';
  /** The link, or the name that the card says more about. */
  children: ReactNode;
};

/**
 * A card that shows below a link while the pointer or the focus is on it. The pointer can go on to it,
 * and Escape takes it away. For a few words use `Tooltip`; for what can be pressed, `Popover`.
 */
export function HoverCard({ card, align = 'start', children }: HoverCardProps) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(
    () => (ref.current === null ? undefined : holdTooltip(ref.current, { side: 'below', align })),
    [align],
  );
  return (
    <span ref={ref} className={s['anchor']}>
      {children}
      <span {...MANUAL} className={cx(s['card'], m['pops'])}>
        {card}
      </span>
    </span>
  );
}

export type PopoverProps = {
  /** The text of the button. */
  label: string;
  /** Shown in place of the label, which becomes the accessible name and the tooltip. */
  icon?: IconLike;
  /** The name of the panel. */
  title: string;
  align?: 'start' | 'center' | 'end';
  children: ReactNode;
};

/**
 * A button that opens a small panel beside it: some settings, more about a word. The page stays in
 * reach. Escape or a click elsewhere closes it. For actions use `Menu`, for what has to be answered `Dialog`.
 */
export function Popover({ label, icon, title, align = 'start', children }: PopoverProps) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => (ref.current === null ? undefined : holdPopover(ref.current, align)), [align]);
  // The browser opens it, gives the focus back, and tells screen readers that the button opens it
  const opener: Record<string, string> = { command: 'toggle-popover', commandfor: id };
  return (
    <span className={s['anchor']}>
      {icon === undefined ? (
        <Button {...opener}>{label}</Button>
      ) : (
        <IconButton {...opener} icon={icon} label={label} />
      )}
      <div
        {...AUTO}
        ref={ref}
        className={cx(s['popover'], m['pops'])}
        id={id}
        role="dialog"
        aria-label={title}
      >
        {children}
      </div>
    </span>
  );
}
