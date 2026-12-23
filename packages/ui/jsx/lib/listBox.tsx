/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useId, useRef, useState, type ReactNode } from '#jsx';

import {
  LIST_MOVES,
  moved,
  startingWith,
  takeKey,
  type ListItem,
  type ListKeyEvent,
} from '../listNav';
import { createTyped } from '../typed';
import { useWords } from './context';
import { FormValue } from './formValue';
import { VisuallyHidden } from './layout';
import { LoadLine } from './loadParts';
import { loadState, type LoadProps } from './loadState';
import { optionId } from './optionId';
import { Options } from './options';

import s from './listBox.module.css';

export type ListBoxProps = LoadProps & {
  /** What is chosen, for screen readers. */
  label: string;
  items: readonly ListItem[];
  /** The ids of what is chosen. */
  selected: readonly string[];
  onSelect: (selected: string[]) => void;
  /** Any number of them. Else choosing one lets the other go. */
  multiple?: boolean;
  /** Its name in a form that is sent. */
  name?: string;
  /** What shows when there is no item, and nothing is loading or failed: `No members yet`. */
  empty?: ReactNode;
};

/**
 * A list to choose from that is always open. The arrows, Home, End and letters go through it, Space
 * or Enter chooses. For a few plain ones use `Choices`, for a closed one `RichSelect`.
 */
export function ListBox(props: ListBoxProps) {
  const { label, items, selected, onSelect, multiple = false, name } = props;
  const id = useId();
  const state = loadState(useWords(), props);
  const isEmpty = items.length === 0 && state.said === null && props.empty !== undefined;
  const [active, setActive] = useState<string | undefined>(undefined);
  const typed = useRef(createTyped());
  const choose = (item: string): void => {
    if (!multiple) onSelect([item]);
    else if (selected.includes(item)) onSelect(selected.filter((other) => other !== item));
    else onSelect([...selected, item]);
  };
  const onKeyDown = (e: ListKeyEvent): void => {
    if (multiple && (e.ctrlKey || e.metaKey) && e.key === 'a') {
      takeKey(e);
      const on = items.filter((item) => item.disabled !== true).map((item) => item.id);
      onSelect(on.every((item) => selected.includes(item)) ? [] : on);
      return;
    }
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const move = LIST_MOVES[e.key];
    if (move !== undefined) setActive(moved(items, active, move));
    else if (e.key === ' ' || e.key === 'Enter') {
      if (active !== undefined) choose(active);
    } else if (e.key.length === 1) {
      setActive(startingWith(items, active, typed.current.add(e.key)) ?? active);
    } else return;
    takeKey(e);
  };
  return (
    <>
      <FormValue name={name} value={selected} />
      <div className={s['list-box']}>
        <Options
          id={id}
          className={s['list']}
          aria-busy={state.busy}
          aria-label={label}
          aria-multiselectable={multiple ? 'true' : undefined}
          aria-activedescendant={optionId(id, items, active)}
          tabIndex={0}
          items={items}
          active={active}
          selected={selected}
          onChoose={(item) => {
            setActive(item.id);
            choose(item.id);
          }}
          onFocus={() => {
            if (active === undefined) setActive(selected[0] ?? moved(items, undefined, 'first'));
          }}
          onKeyDown={onKeyDown}
        />
        <LoadLine state={state} onRetry={props.onRetry} block={items.length === 0} />
        {isEmpty ? <div className={s['empty']}>{props.empty}</div> : null}
        <VisuallyHidden status>{state.said}</VisuallyHidden>
      </div>
    </>
  );
}
