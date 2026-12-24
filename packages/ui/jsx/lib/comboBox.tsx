/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ChevronDownIcon } from '#icons';
import { useEffect, useRef, useState, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { IconButton } from '../button';
import { TextField } from '../field';
import type { ListItem } from '../listNav';
import { lookOf, type LookProps } from '../look';
import { useWords } from './context';
import { FormValue } from './formValue';
import { VisuallyHidden } from './layout';
import { LoadLine } from './loadParts';
import { loadState, retryOf, type LoadProps } from './loadState';
import { Options } from './options';
import { keepFocus, MANUAL, showBeside } from './popup';
import { Tags } from './tags';
import { useCombo } from './useCombo';

import m from '../../src/motion.module.css';
import s from './choose.module.css';

type FieldProps<T extends ListItem> = LookProps &
  LoadProps & {
    /** Given by a `FormField`. */
    id?: string;
    'aria-label'?: string;
    'aria-describedby'?: string | undefined;
    invalid?: boolean;
    required?: boolean;
    disabled?: boolean;
    placeholder?: string;
    /** Its name in a form that is sent, with the `id` of what is chosen. */
    name?: string;
    /** What there is to choose. With `onSearch`, what was found for the words so far. */
    items: readonly T[];
    /** Finds the items elsewhere, such as on a server. Called for each change of the words. */
    onSearch?: (text: string) => void;
    /** What is said, and shown when there is none: `(count) => count === 0 ? 'No results' : ...`. */
    countText?: (count: number) => string;
    /** The name of the button that opens the list: `Show the list`. */
    openLabel?: string;
  };

/** The field with its list, for both of the components below. */
function Field<T extends ListItem>(
  props: FieldProps<T> & {
    combo: ReturnType<typeof useCombo<T>>;
    value: string;
    selected: readonly string[];
    multiple?: boolean;
    children?: ReactNode;
  },
) {
  const words = useWords();
  const { combo, value, selected, children } = props;
  const { countText = words.found, openLabel = words.openList } = props;
  const { id, invalid = false, required = false, disabled = false, placeholder = '' } = props;
  const { size, accent, className, style } = props;
  const field = useRef<HTMLSpanElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const { open } = combo;
  useEffect(() => (open ? showBeside(popup.current, field.current) : undefined), [open]);
  // The list has the name of the field. Without `aria-label` that is a `<label>` of the page, such
  // as the one of a `FormField`, which only the page knows
  const ownLabel = props['aria-label'];
  const [labelOf, setLabelOf] = useState<{ id?: string; text?: string }>({});
  useEffect(() => {
    const label =
      ownLabel === undefined ? field.current?.querySelector('input')?.labels?.[0] : undefined;
    const next =
      label === undefined ? {} : label.id === '' ? { text: label.textContent } : { id: label.id };
    setLabelOf((now) => (now.id === next.id && now.text === next.text ? now : next));
  }, [ownLabel, id]);
  const count = combo.shown.length;
  const state = loadState(words, props);
  const status = state.said ?? countText(count);
  return (
    <span {...lookOf(s['choose'], { size, accent, className, style })}>
      {children}
      <span ref={field} className={s['input-row']}>
        <TextField
          {...combo.input}
          {...(id === undefined ? {} : { id })}
          className={s['input']}
          aria-label={ownLabel}
          aria-describedby={props['aria-describedby']}
          invalid={invalid}
          required={required}
          disabled={disabled}
          placeholder={placeholder}
          value={value}
        />
        <IconButton
          className={s['toggle']}
          icon={<ChevronDownIcon />}
          label={openLabel}
          tabIndex={-1}
          disabled={disabled}
          onMouseDown={keepFocus}
          onClick={(e: { currentTarget: unknown }) => {
            if (e.currentTarget instanceof Element)
              e.currentTarget.parentElement?.querySelector('input')?.focus();
            combo.toggle();
          }}
        />
      </span>
      <FormValue
        name={props.name}
        value={props.multiple === true ? selected : (selected[0] ?? '')}
        disabled={disabled}
      />
      <div {...MANUAL} ref={popup} className={cx(s['popup'], m['pops'])}>
        <Options
          {...combo.list}
          aria-label={
            labelOf.id === undefined ? (ownLabel ?? labelOf.text ?? openLabel) : undefined
          }
          aria-labelledby={labelOf.id}
          aria-multiselectable={props.multiple === true ? 'true' : undefined}
          aria-busy={state.busy}
          selected={selected}
          onMouseDown={keepFocus}
        />
        {state.said === null ? (
          count === 0 ? (
            <div className={s['status']} aria-hidden="true">
              {status}
            </div>
          ) : null
        ) : (
          // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- 押しても欄のフォーカスを保つだけ
          <div onMouseDown={keepFocus}>
            <LoadLine state={state} onRetry={props.onRetry} />
          </div>
        )}
      </div>
      {/* Always there: a screen reader only reads what changes in an element it already knows */}
      <VisuallyHidden status>{open ? status : null}</VisuallyHidden>
    </span>
  );
}

export type ComboBoxProps<T extends ListItem = ListItem> = FieldProps<T> & {
  value: T | undefined;
  /** `undefined` when the field is emptied. */
  onChange: (value: T | undefined) => void;
};

/**
 * Finds one item in a long list by typing. Words that are not in the list are not kept: when the
 * focus leaves, the field shows what was chosen.
 */
export function ComboBox<T extends ListItem>({ value, onChange, ...props }: ComboBoxProps<T>) {
  const combo = useCombo<T>({
    items: props.items,
    onSearch: props.onSearch,
    onNone: retryOf(props),
    onChoose: onChange,
    onEmptied: () => {
      if (value !== undefined) onChange(undefined);
    },
  });
  return (
    <Field
      {...props}
      combo={combo}
      value={combo.text ?? value?.title ?? ''}
      selected={value === undefined ? [] : [value.id]}
    />
  );
}

export type MultiSelectProps<T extends ListItem = ListItem> = FieldProps<T> & {
  /** The name of the list of what is chosen: `Chosen`. */
  chosenLabel?: string;
  removeLabel?: (title: string) => string;
  value: readonly T[];
  onChange: (value: T[]) => void;
};

/** Finds several items in a long list. What is chosen shows above the field, to be taken away. */
export function MultiSelect<T extends ListItem>(props: MultiSelectProps<T>) {
  const words = useWords();
  const { chosenLabel = words.chosen, removeLabel, value, onChange, ...field } = props;
  const without = (id: string): T[] => value.filter((item) => item.id !== id);
  const combo = useCombo<T>({
    items: field.items,
    onSearch: field.onSearch,
    onNone: retryOf(field),
    keepOpen: true,
    onChoose: (item) => {
      const others = without(item.id);
      onChange(others.length < value.length ? others : [...value, item]);
    },
    onBack: () => onChange(value.slice(0, -1)),
  });
  return (
    <Field
      {...field}
      multiple
      combo={combo}
      value={combo.text ?? ''}
      selected={value.map(({ id }) => id)}
    >
      <span className={s['chosen']}>
        {value.length === 0 ? null : (
          <Tags
            label={chosenLabel}
            items={value}
            removeLabel={removeLabel ?? words.remove}
            {...(field.disabled === true
              ? {}
              : { onRemove: (id: string) => onChange(without(id)) })}
          />
        )}
      </span>
    </Field>
  );
}
