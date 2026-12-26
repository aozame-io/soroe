/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CheckIcon } from '#icons';
import type { ComponentProps } from '#jsx';

import { cx } from '../src/dom';
import { ariaBool } from './aria';
import { command } from './command';
import { Icon, type IconLike } from './icon';
import { Kbd } from './kbd';

import s from '../src/menu.module.css';
import m from '../src/motion.module.css';

/**
 * The box of a popup menu. Whoever opens it places it and sets `hidden`.
 */
export function MenuBody({ className, ...props }: ComponentProps<'div'>) {
  return <div role="menu" {...props} className={cx(s['menu-body'], m['pops'], className)} />;
}

/** What a menu opens from: the button and the `MenuBody`, which is placed below it. */
export function MenuAnchor({ className, ...props }: ComponentProps<'div'>) {
  return <div {...props} className={cx(s['menu'], className)} />;
}

export type MenuItemProps = {
  title: string;
  onClick?: () => void;
  /** The id of a `Dialog` to open, as in `Button`. */
  opens?: string | undefined;
  /** Makes it a toggle, with a check mark while it is on. */
  checked?: boolean | undefined;
  icon?: IconLike | undefined;
  /** The shortcut, already formatted for the platform. */
  keys?: string | undefined;
};

/** One action of a menu. */
export function MenuItem({ title, onClick, opens, checked, icon, keys }: MenuItemProps) {
  return (
    <button
      className={s['menu-item']}
      type="button"
      {...command(opens)}
      role={checked === undefined ? 'menuitem' : 'menuitemcheckbox'}
      aria-checked={checked === undefined ? undefined : ariaBool(checked)}
      {...(onClick === undefined ? {} : { onClick })}
    >
      {icon === undefined ? (
        <span className={s['menu-check']}>
          {checked === true ? <Icon name={CheckIcon} /> : null}
        </span>
      ) : (
        <Icon name={icon} />
      )}
      <span className={s['menu-title']}>{title}</span>
      {keys === undefined ? null : <Kbd>{keys}</Kbd>}
    </button>
  );
}

/** A line between groups of menu items. */
export function MenuSeparator() {
  return <hr className={s['menu-sep']} />;
}
