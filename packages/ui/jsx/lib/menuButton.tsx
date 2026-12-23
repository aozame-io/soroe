/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Icon, type IconLike } from '../icon';
import { MenuBody, MenuDetails } from '../menu';

import b from '../../src/button.module.css';
import s from './menuButton.module.css';

export type MenuProps = {
  /** The text of the button. */
  label: string;
  /** Shown in place of the label, which becomes the accessible name and the tooltip. */
  icon?: IconLike | undefined;
  /** The side of the button that the list lines up with. */
  align?: 'start' | 'end';
  /** `MenuItem`s and `MenuSeparator`s. */
  children: ReactNode;
};

/**
 * A button that opens a list of actions. An action closes it; an item with `checked` leaves it open.
 * Arrows, Home, End and letters move in it; Escape, Tab or a click elsewhere closes it.
 */
export function Menu({ label, icon, align = 'start', children }: MenuProps) {
  const name = icon === undefined ? undefined : label;
  return (
    <MenuDetails floats={align}>
      <summary
        className={icon === undefined ? b['btn'] : b['icon-btn']}
        title={name}
        aria-label={name}
        aria-haspopup="menu"
      >
        {icon === undefined ? label : <Icon name={icon} />}
      </summary>
      <MenuBody aria-label={label} className={cx(align === 'end' && s['is-end'])}>
        {children}
      </MenuBody>
    </MenuDetails>
  );
}
