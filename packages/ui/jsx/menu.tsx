/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useRef, type ComponentProps, type ReactNode } from '#jsx';

import { checkedOf, cx } from '../src/dom';
import type { IconRef } from '../src/icons';
import { ariaBool } from './aria';
import { Icon } from './icon';
import { Kbd } from './kbd';

import s from '../src/menu.module.css';

/**
 * The box of a popup menu. Whoever opens it places it and sets `hidden`. A box of checkboxes
 * (`MenuCheckbox`) is a labelled `group`: a `menu` may only hold menu items.
 */
export function MenuBody({ className, ...props }: ComponentProps<'div'>) {
  return <div role="menu" {...props} className={cx(s['menu-body'], className)} />;
}

/** What a menu opens from: the button and the `MenuBody`, which is placed below it. */
export function MenuAnchor({ className, ...props }: ComponentProps<'div'>) {
  return <div {...props} className={cx(s['menu'], className)} />;
}

export type MenuItemProps = {
  title: string;
  onClick: () => void;
  /** Makes it a toggle, with a check mark while it is on. */
  checked?: boolean | undefined;
  icon?: IconRef | undefined;
  /** The shortcut, already formatted for the platform. */
  keys?: string | undefined;
};

/** One action of a menu. */
export function MenuItem({ title, onClick, checked, icon, keys }: MenuItemProps) {
  return (
    <button
      className={s['menu-item']}
      type="button"
      role={checked === undefined ? 'menuitem' : 'menuitemcheckbox'}
      aria-checked={checked === undefined ? undefined : ariaBool(checked)}
      onClick={onClick}
    >
      {icon === undefined ? (
        <span className={s['menu-check']}>{checked === true ? <Icon name="check" /> : null}</span>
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

/** A menu item that holds a checkbox: the menu stays open while several are ticked. */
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

/** A menu item that holds a field, such as a `<select>`, with its label before it. */
export function MenuField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className={s['menu-item']}>
      <span className={s['menu-title']}>{label}</span>
      {children}
    </label>
  );
}

/** `<details>` as a menu: its `<summary>` opens it, a click elsewhere closes it. */
export function MenuDetails({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (e: Event): void => {
      const details = ref.current;
      if (details !== null && e.target instanceof Node && !details.contains(e.target))
        details.open = false;
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);
  return (
    <details ref={ref} className={s['menu']}>
      {children}
    </details>
  );
}
