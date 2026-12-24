/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useId, useRef } from '#jsx';

import { cx } from '../../src/dom';
import { ColorGroup, type ColorGroupProps } from './colorParts';
import { parseCode } from './colorSpaces';
import { AUTO, holdPopover } from './popup';

import m from '../../src/motion.module.css';
import s from './colorPopover.module.css';

export type ColorPopoverProps = Omit<ColorGroupProps, 'className' | 'style'> & {
  /** Shows the label on the button, before the color. Else it is only said. */
  labelled?: boolean;
  /** The side of the button that the panel lines up with. */
  align?: 'start' | 'center' | 'end';
};

/**
 * A small button with the color and its code that opens the picker beside it: for a form or a row
 * of settings, where an open picker has no room. Escape or a press elsewhere closes it.
 */
export function ColorPopover({
  label,
  labelled = false,
  align = 'start',
  children,
  ...group
}: ColorPopoverProps) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => (ref.current === null ? undefined : holdPopover(ref.current, align)), [align]);
  const given = parseCode(group.value) ?? '#000000';
  const code = group.alpha === true ? given : given.slice(0, 7);
  // The browser opens it, gives the focus back, and tells screen readers that the button opens it
  const opener: Record<string, string> = { command: 'toggle-popover', commandfor: id };
  return (
    <span className={s['anchor']}>
      <button {...opener} className={s['opener']} type="button" aria-label={`${label}: ${code}`}>
        {labelled ? <span>{label}</span> : null}
        <span className={s['chip']}>
          <span className={s['fill']} style={{ background: code }} />
        </span>
        <span className={s['code']}>{code}</span>
      </button>
      <div
        {...AUTO}
        ref={ref}
        className={cx(s['panel'], m['pops'])}
        id={id}
        role="dialog"
        aria-label={label}
      >
        <ColorGroup {...group} label={label}>
          {children}
        </ColorGroup>
      </div>
    </span>
  );
}
