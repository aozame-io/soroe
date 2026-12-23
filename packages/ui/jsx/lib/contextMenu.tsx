/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useRef, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { MenuBody } from '../menu';
import { holdContextMenu } from './menuAt';
import { MANUAL } from './popup';

import s from './contextMenu.module.css';

export type ContextMenuProps = {
  /** What the actions are for, for screen readers: `Actions for the file`. */
  label: string;
  /** `MenuItem`s and `MenuSeparator`s. */
  menu: ReactNode;
  /** What the menu belongs to: a row, a card, a picture. */
  children: ReactNode;
  /** For its place on the page. */
  className?: string | undefined;
};

/**
 * A list of actions that opens where the context menu is asked for: a right click, a long press,
 * Shift+F10 or the menu key. Not every user finds it, so each action must also be somewhere in sight,
 * such as in a `Menu` on the row.
 */
export function ContextMenu({ label, menu, children, className }: ContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => (ref.current === null ? undefined : holdContextMenu(ref.current)), []);
  return (
    <div ref={ref} className={cx(s['area'], className)}>
      {children}
      <div {...MANUAL} className={s['popup']}>
        <MenuBody aria-label={label} className={s['list']}>
          {menu}
        </MenuBody>
      </div>
    </div>
  );
}
