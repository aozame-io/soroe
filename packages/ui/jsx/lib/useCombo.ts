import { useId, useState } from '#jsx';

import { ariaBool } from '../aria';
import {
  ARROWS,
  isComposing,
  matching,
  moved,
  takeKey,
  type ListItem,
  type ListKeyEvent,
} from '../listNav';
import { inputOf, type FieldEvent } from './input';
import { optionId } from './optionId';

type ComboOptions<T extends ListItem> = {
  items: readonly T[];
  /** Finds the items elsewhere. Then `items` are shown as they are. */
  onSearch?: ((text: string) => void) | undefined;
  onChoose: (item: T) => void;
  /** Enter while nothing is under the arrows: the way to try again without a mouse. */
  onNone?: (() => void) | undefined;
  /** Stays open for the next one. */
  keepOpen?: boolean;
  onEmptied?: () => void;
  /** Backspace in an empty field. */
  onBack?: () => void;
};

/**
 * A text field that finds items of a list, as the ARIA Authoring Practices describe a combobox: the
 * focus stays in the field, and `aria-activedescendant` says where the arrows are in the list.
 */
export function useCombo<T extends ListItem>(o: ComboOptions<T>) {
  const listId = useId();
  /** What is typed. Undefined: nothing since the last choice. */
  const [text, setText] = useState<string | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string | undefined>(undefined);

  const shown = text === undefined || o.onSearch !== undefined ? o.items : matching(o.items, text);
  const close = (): void => {
    setOpen(false);
    setText(undefined);
    setActive(undefined);
  };
  const choose = (item: T): void => {
    o.onChoose(item);
    if (o.keepOpen === true) {
      setText(undefined);
      setActive(item.id);
      if (text !== undefined) o.onSearch?.('');
    } else close();
  };
  const onKeyDown = (e: ListKeyEvent & FieldEvent): void => {
    if (isComposing(e) || e.ctrlKey || e.metaKey) return;
    const move = ARROWS[e.key];
    if (move !== undefined) {
      setOpen(true);
      if (open) setActive(moved(shown, active, move));
      else setActive(moved(shown, undefined, move === 'next' ? 'first' : 'last'));
      takeKey(e);
    } else if (e.key === 'Enter' && open) {
      const item = shown.find(({ id }) => id === active);
      if (item === undefined && o.onNone === undefined) return;
      if (item === undefined) o.onNone?.();
      else choose(item);
      takeKey(e);
    } else if (e.key === 'Escape' && open) {
      close();
      takeKey(e);
    } else if (e.key === 'Backspace' && inputOf(e)?.value === '') o.onBack?.();
  };
  return {
    text,
    open,
    shown,
    toggle: () => (open ? close() : setOpen(true)),
    list: { id: listId, items: shown, active, onChoose: choose },
    input: {
      role: 'combobox',
      autoComplete: 'off',
      'aria-autocomplete': 'list',
      'aria-expanded': ariaBool(open),
      'aria-controls': listId,
      'aria-activedescendant': open ? optionId(listId, shown, active) : undefined,
      onClick: () => setOpen(true),
      onBlur: close,
      onKeyDown,
      onInput: (e: FieldEvent) => {
        const value = inputOf(e)?.value ?? '';
        setText(value);
        setOpen(true);
        setActive(undefined);
        if (value === '') o.onEmptied?.();
        o.onSearch?.(value);
      },
    },
  } as const;
}
