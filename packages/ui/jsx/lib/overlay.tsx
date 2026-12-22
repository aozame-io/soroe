/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useId, useRef, type ReactNode } from '#jsx';

import type { IconRef } from '../../src/icons';
import { Button, IconButton } from '../button';
import { holdBeside } from './popup';
import { holdTooltip } from './tooltip';

import s from './overlay.module.css';

/** `popover`, which the types of the frameworks do not agree on. */
const AUTO: Record<string, string> = { popover: 'auto' };
const MANUAL: Record<string, string> = { popover: 'manual' };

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
      <span {...MANUAL} className={s['tooltip']} id={id} role="tooltip">
        {text}
      </span>
    </span>
  );
}

export type PopoverProps = {
  /** The text of the button. */
  label: string;
  /** Shown in place of the label, which becomes the accessible name and the tooltip. */
  icon?: IconRef;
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
  useEffect(() => {
    const panel = ref.current;
    if (panel === null) return undefined;
    let letGo = (): void => undefined;
    const onToggle = (): void => {
      letGo();
      const button = panel.previousElementSibling;
      const isOpen = panel.matches(':popover-open') && button !== null;
      letGo = isOpen ? holdBeside(panel, button, { side: 'below', align }) : () => undefined;
    };
    panel.addEventListener('toggle', onToggle);
    return () => {
      panel.removeEventListener('toggle', onToggle);
      letGo();
    };
  }, [align]);
  // The browser opens it, gives the focus back, and tells screen readers that the button opens it
  const opener: Record<string, string> = { command: 'toggle-popover', commandfor: id };
  return (
    <span className={s['anchor']}>
      {icon === undefined ? (
        <Button {...opener}>{label}</Button>
      ) : (
        <IconButton {...opener} icon={icon} label={label} />
      )}
      <div {...AUTO} ref={ref} className={s['popover']} id={id} role="dialog" aria-label={title}>
        {children}
      </div>
    </span>
  );
}
