/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CheckIcon } from '#icons';
import { useEffect, useRef, type ComponentProps, type ReactNode } from '#jsx';

import { checkedOf, cx } from '../src/dom';
import { holdMenu } from '../src/keys';
import { ariaBool } from './aria';
import { command } from './command';
import { Icon, type IconLike } from './icon';
import { Kbd } from './kbd';

import s from '../src/menu.module.css';
import m from '../src/motion.module.css';

/**
 * The box of a popup menu. Whoever opens it places it and sets `hidden`. A box of checkboxes and
 * fields, as in `ToolMenu`, is a labelled `group`: a `menu` may only hold menu items.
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

export type MenuCheckboxProps = {
  title: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
};

/**
 * A row of a `ToolMenu` that holds a checkbox. Not exported: in a menu, a `MenuItem` with `checked`
 * turns something on and off.
 */
export function MenuCheckbox({ title, checked, onChange }: MenuCheckboxProps) {
  return (
    <label className={s['menu-item']}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e: { target: EventTarget | null }) => onChange(checkedOf(e))}
      />
      {title}
    </label>
  );
}

export type MenuFieldProps = {
  /** Shown before the field, and its name. */
  label: string;
  /** The field: a `Select`, for example. */
  children: ReactNode;
};

/**
 * A row with a field and its label before it, below the checkboxes of a `ToolMenu`. It is not for
 * a `Menu`, which may only hold `MenuItem`s.
 */
export function MenuField({ label, children }: MenuFieldProps) {
  return (
    <label className={s['menu-item']}>
      <span className={s['menu-title']}>{label}</span>
      {children}
    </label>
  );
}

/**
 * `<details>` as a menu: its `<summary>` opens it; Escape, a click elsewhere and Tab close it. With
 * `floats` the list lies over the page, so that a box that scrolls, such as a table, does not cut it off.
 */
export function MenuDetails({ floats, children }: MenuDetailsProps) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => (ref.current === null ? undefined : holdMenu(ref.current, floats)), [floats]);
  return (
    <details ref={ref} className={s['menu']}>
      {children}
    </details>
  );
}
type MenuDetailsProps = { floats?: 'start' | 'end'; children: ReactNode };
