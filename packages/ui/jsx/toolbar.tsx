/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ComponentProps } from '#jsx';

import { cx } from '../src/dom';
import { ariaBool } from './aria';
import { Icon, type IconLike } from './icon';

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
  icon: IconLike;
  /** The accessible name and the tooltip, with the shortcut: `Zoom in [⌥ +]`. */
  label: string;
  onClick: () => void;
  /** On or off, for a tool that stays pressed. Leave it out for one that only does something. */
  pressed?: boolean | undefined;
  disabled?: boolean;
  className?: string | undefined;
};

/** A button of a bar with only an icon. */
export function ToolButton({
  icon,
  label,
  onClick,
  pressed,
  disabled = false,
  className,
}: ToolButtonProps) {
  return (
    <Tool
      title={label}
      aria-label={label}
      aria-pressed={pressed === undefined ? undefined : ariaBool(pressed)}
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
