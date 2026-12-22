/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ComponentProps, ReactNode } from '#jsx';

import { cx } from '../src/dom';
import type { IconRef } from '../src/icons';
import type { MenuItem as ToolMenuItem } from '../src/toolbar';
import { ariaBool } from './aria';
import { Icon } from './icon';
import { MenuBody, MenuCheckbox, MenuDetails } from './menu';

import s from '../src/toolbar.module.css';

export type ToolProps = ComponentProps<'button'> & {
  /** Highlights a tool that has no `aria-pressed`: one that opens a menu, while something in it is on. */
  active?: boolean;
};

/** A button of a bar, for what `ToolButton` has no prop for. Pressed, it is highlighted. */
export function Tool({ active = false, className, ...props }: ToolProps) {
  return (
    <button
      type="button"
      {...props}
      className={cx(s['tool'], active && s['is-active'], className)}
    />
  );
}

export type ToolButtonProps = {
  icon: IconRef;
  /** The accessible name and the tooltip, with the shortcut: `Zoom in [⌥ +]`. */
  label: string;
  onClick: () => void;
  /** On or off, for a tool that stays pressed. Leave it out for one that only does something. */
  active?: boolean | undefined;
  disabled?: boolean;
  className?: string | undefined;
};

/** A button of a bar with only an icon. */
export function ToolButton({
  icon,
  label,
  onClick,
  active,
  disabled = false,
  className,
}: ToolButtonProps) {
  return (
    <Tool
      title={label}
      aria-label={label}
      aria-pressed={active === undefined ? undefined : ariaBool(active)}
      disabled={disabled}
      className={className}
      onClick={onClick}
    >
      <Icon name={icon} size="l" />
    </Tool>
  );
}

/** A line between groups of tools with different roles. */
export function ToolSeparator() {
  return <span className={s['sep']} />;
}

export type ToolMenuProps = {
  icon: IconRef;
  label: string;
  items: readonly ToolMenuItem[];
  onToggle: (id: string, checked: boolean) => void;
  disabled?: boolean;
  /** Below the checkboxes. */
  children?: ReactNode;
};

/** A button of a bar that opens a list of checkboxes. */
export function ToolMenu({
  icon,
  label,
  items,
  onToggle,
  disabled = false,
  children,
}: ToolMenuProps) {
  return (
    <MenuDetails>
      <summary
        className={cx(s['tool'], items.some((item) => item.checked) && s['is-active'])}
        title={label}
        aria-label={label}
        aria-disabled={disabled ? 'true' : undefined}
        onClick={(e: { preventDefault: () => void }) => {
          if (disabled) e.preventDefault();
        }}
      >
        <Icon name={icon} size="l" />
      </summary>
      <MenuBody role="group" aria-label={label} className={s['popup']}>
        {items.map(({ id, title, checked }) => (
          <MenuCheckbox
            key={id}
            title={title}
            checked={checked}
            onChange={(on) => onToggle(id, on)}
          />
        ))}
        {children}
      </MenuBody>
    </MenuDetails>
  );
}
