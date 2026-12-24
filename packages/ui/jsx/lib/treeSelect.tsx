/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ChevronRightIcon } from '#icons';
import { useEffect, useId, useRef, useState } from '#jsx';

import { cx } from '../../src/dom';
import { ariaBool } from '../aria';
import { Icon } from '../icon';
import { lookOf, type LookProps } from '../look';
import { Tree } from '../tree';
import type { TreeItem } from '../treeNav';
import { useWords } from './context';
import { FolderNotes } from './folderNotes';
import { FormValue } from './formValue';
import { VisuallyHidden } from './layout';
import { LoadLine } from './loadParts';
import { loadState, type LoadProps } from './loadState';
import { AUTO, holdPopover } from './popup';
import { useTreeLines } from './treeLines';
import { findInTree } from './treePath';

import f from '../../src/field.module.css';
import m from '../../src/motion.module.css';
import s from './choose.module.css';

export type TreeSelectProps = LookProps &
  LoadProps & {
    /** Given by a `FormField`. */
    id?: string;
    'aria-label'?: string;
    'aria-describedby'?: string | undefined;
    invalid?: boolean;
    required?: boolean;
    disabled?: boolean;
    /** The tree to choose from. An item with `children` holds others. */
    items: readonly TreeItem[];
    /** The id of what is chosen. */
    value: string | undefined;
    onChange: (value: string) => void;
    /** Gets what is open then, and the item that was opened or closed: to fetch what is in it. */
    onExpand?: ((expanded: string[], id: string) => void) | undefined;
    /** Shows `Try again` beside the `error` of an item, and gets its id when it is pressed. */
    onRetryItem?: ((id: string) => void) | undefined;
    /** Shown while nothing is chosen: `Choose a folder`. */
    placeholder: string;
    /** Only an item that holds no others can be chosen. One that does opens and closes. */
    leavesOnly?: boolean;
    /** Its name in a form that is sent. */
    name?: string;
  };

/**
 * One item out of a tree: a folder to move a file to, a category with categories in it. The tree
 * opens below the field, with the way to what is chosen open. For a flat list use `RichSelect`.
 */
export function TreeSelect(props: TreeSelectProps) {
  const {
    id,
    items,
    value,
    onChange,
    placeholder,
    onExpand,
    leavesOnly = false,
    name,
    invalid = false,
    required = false,
    disabled = false,
    size,
    accent,
    className,
    style,
  } = props;
  const popupId = useId();
  const state = loadState(useWords(), props);
  const popupRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const lines = useTreeLines(props.onRetryItem);
  const chosen = findInTree(items, value);
  const [expanded, setExpanded] = useState<readonly string[]>(() => chosen?.above ?? []);
  const openRef = useRef(expanded);
  const expand = (next: string[], at: string): void => {
    // A press on a folder comes as a choice and as an opening: once is enough
    if (openRef.current.includes(at) === next.includes(at)) return;
    openRef.current = next;
    setExpanded(next);
    onExpand?.(next, at);
  };
  useEffect(
    () =>
      popupRef.current === null ? undefined : holdPopover(popupRef.current, 'start', setIsOpen),
    [],
  );
  useEffect(() => {
    const popup = popupRef.current;
    if (!isOpen || popup === null) return;
    // At least as wide as the field, with the focus on the row the Tab key would reach
    const width =
      popup.previousElementSibling instanceof HTMLElement
        ? popup.previousElementSibling.offsetWidth
        : 0;
    popup.style.minWidth = `${String(width)}px`;
    popup.querySelector<HTMLElement>('[role="treeitem"][tabindex="0"]')?.focus();
  }, [isOpen]);
  const choose = (next: string): void => {
    const isFolder = findInTree(items, next)?.item.children !== undefined;
    if (leavesOnly && isFolder) {
      expand(
        expanded.includes(next) ? expanded.filter((one) => one !== next) : [...expanded, next],
        next,
      );
      return;
    }
    // The browser gives the focus back to the field
    popupRef.current?.hidePopover();
    if (next !== value) onChange(next);
  };
  // The browser opens it, and tells screen readers that the button does
  const opener: Record<string, string> = { command: 'toggle-popover', commandfor: popupId };
  return (
    <span {...lookOf(s['choose'], { size, accent, className, style })}>
      <button
        {...opener}
        className={cx(f['input'], s['button'], invalid && f['is-invalid'])}
        type="button"
        role="combobox"
        aria-haspopup="tree"
        aria-controls={popupId}
        aria-expanded={ariaBool(isOpen)}
        aria-invalid={invalid ? 'true' : undefined}
        aria-required={required ? 'true' : undefined}
        aria-label={props['aria-label']}
        aria-describedby={props['aria-describedby']}
        disabled={disabled}
        {...(id === undefined ? {} : { id })}
      >
        {chosen?.item.icon === undefined ? null : <Icon name={chosen.item.icon} />}
        <span className={s['value']}>{chosen?.item.title ?? placeholder}</span>
        <span className={s['arrow']}>
          <Icon name={ChevronRightIcon} size="s" />
        </span>
      </button>
      <div {...AUTO} ref={popupRef} id={popupId} className={cx(s['popup'], s['tree'], m['pops'])}>
        <Tree
          label={props['aria-label'] ?? placeholder}
          items={items}
          expanded={expanded}
          onExpand={expand}
          selected={value}
          onSelect={choose}
          aria-busy={state.busy}
          lines={lines}
        />
        <LoadLine state={state} onRetry={props.onRetry} />
        <VisuallyHidden status>
          {isOpen ? state.said : null}
          {isOpen ? <FolderNotes items={items} expanded={expanded} /> : null}
        </VisuallyHidden>
      </div>
      <FormValue name={name} value={value ?? ''} disabled={disabled} />
    </span>
  );
}
