/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ChevronRightIcon } from '#icons';
import type { ReactNode } from '#jsx';

import { cx } from '../src/dom';
import { keepFocus, toggleSelectList, type SelectItem } from '../src/toolSelect';
import { Icon } from './icon';

import s from '../src/toolSelect.module.css';

/** What is used of a key event, which each framework types in its own way. */
type KeyEvent = Pick<
  KeyboardEvent,
  'altKey' | 'currentTarget' | 'key' | 'preventDefault' | 'stopPropagation'
>;

export type ToolSelectProps = {
  label: string;
  /** An item with the value '' resets the choice. */
  items: readonly SelectItem[];
  /** Matched against the items' values. */
  value: string | undefined;
  onChange: (value: string) => void;
  /** An icon before the value. */
  prefix?: ReactNode;
  disabled?: boolean;
  /** Tooltip, when it says more than the label. */
  title?: string | undefined;
  /** Shows the label before the value, for a tool without an icon. */
  showLabel?: boolean;
  /**
   * Shows only the icon (`prefix`), for a choice that is made now and then. The value is still in the
   * name and the tooltip, and a choice that can be reset is highlighted.
   */
  iconOnly?: boolean;
};

/**
 * A button of a bar with the chosen value, that opens the list of values. The list hangs on <body>
 * and is the one of the DOM function (`src/toolSelect.ts`), which also keeps `aria-expanded`.
 */
export function ToolSelect(props: ToolSelectProps) {
  const { label, items, value, prefix, disabled = false, title } = props;
  const { showLabel = false, iconOnly = false } = props;
  const chosen = items.find((item) => item.value === value && item.value !== '');
  const resettable = items.some((item) => item.value === '');
  const name = chosen === undefined ? label : `${label}: ${chosen.title}`;
  const toggle = ({ currentTarget }: Pick<Event, 'currentTarget'>): void => {
    if (currentTarget instanceof HTMLElement) toggleSelectList(currentTarget, props);
  };
  return (
    <button
      type="button"
      className={cx(
        s['select'],
        iconOnly && s['is-icon'],
        resettable && chosen !== undefined && s['is-active'],
      )}
      title={iconOnly && chosen !== undefined && !disabled ? name : (title ?? name)}
      aria-label={name}
      aria-haspopup="listbox"
      aria-expanded="false"
      data-tool={label}
      data-on={resettable && chosen !== undefined ? '' : undefined}
      disabled={disabled}
      onMouseDown={keepFocus}
      onClick={toggle}
      onKeyDown={(event: KeyEvent) => {
        if (event.altKey || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
        event.preventDefault();
        event.stopPropagation();
        toggle(event);
      }}
    >
      {prefix}
      {iconOnly ? null : <span>{showLabel ? name : (chosen?.title ?? label)}</span>}
      <Icon name={ChevronRightIcon} size="s" />
    </button>
  );
}
