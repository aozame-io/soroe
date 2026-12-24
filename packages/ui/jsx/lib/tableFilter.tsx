/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { FilterIcon } from '#icons';
import { useEffect, useId, useRef, useState, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Button, IconButton } from '../button';
import { Choice, Choices, TextField } from '../field';
import { useWords } from './context';
import { DateField } from './dateField';
import { FormField } from './formField';
import { inputOf, type FieldEvent } from './input';
import { AUTO, holdPopover } from './popup';
import { isFiltering, type Filter } from './tableRows';

import m from '../../src/motion.module.css';
import s from './tableFilter.module.css';

/** One thing to tick in a filter. `id` is what the `value` of the column gives. */
export type FilterOption = { id: string; title: string };

/** How a column is filtered: the kind of field, or the choices to tick. */
export type FilterKind = 'text' | 'number' | 'date' | readonly FilterOption[];

export type ColumnFilterProps = {
  /** The title of the column. */
  title: string;
  kind: FilterKind;
  filter: Filter | undefined;
  /** `undefined` takes the filter of the column away. */
  onFilter: (filter: Filter | undefined) => void;
  locale?: string | undefined;
};

/** Digits as they are typed in Japanese too: `１２` is 12. Nothing, or no number, is no end. */
function typedNumber(text: string): number | undefined {
  const plain = text.normalize('NFKC').replaceAll(',', '').trim();
  const number = Number(plain);
  return plain === '' || Number.isNaN(number) ? undefined : number;
}

type EndProps = { id: string; value: number | undefined; onChange: (value?: number) => void };

/** One end of a range of numbers. What is typed stays as typed while it means the same number. */
function NumberEnd({ id, value, onChange }: EndProps) {
  const [typed, setTyped] = useState('');
  return (
    <TextField
      id={id}
      inputMode="decimal"
      autoComplete="off"
      value={typedNumber(typed) === value ? typed : String(value ?? '')}
      onInput={(e: FieldEvent) => {
        const text = inputOf(e)?.value ?? '';
        setTyped(text);
        onChange(typedNumber(text));
      }}
    />
  );
}

type Named = { name: string };

/** The fields of one kind of filter. */
function Fields({ title, kind, filter, onFilter, locale, name }: ColumnFilterProps & Named) {
  const words = useWords();
  const now: Filter = filter ?? {};
  if (kind === 'text') {
    return (
      <TextField
        type="search"
        aria-label={name}
        placeholder={title}
        autoComplete="off"
        value={'text' in now ? now.text : ''}
        onInput={(e: FieldEvent) => onFilter({ text: inputOf(e)?.value ?? '' })}
      />
    );
  }
  if (kind === 'number') {
    const range = {
      min: 'min' in now ? now.min : undefined,
      max: 'max' in now ? now.max : undefined,
    };
    return (
      <div className={s['range']}>
        <FormField label={words.minimum}>
          {({ id }) => (
            <NumberEnd id={id} value={range.min} onChange={(min) => onFilter({ ...range, min })} />
          )}
        </FormField>
        <FormField label={words.maximum}>
          {({ id }) => (
            <NumberEnd id={id} value={range.max} onChange={(max) => onFilter({ ...range, max })} />
          )}
        </FormField>
      </div>
    );
  }
  if (kind === 'date') {
    const range = {
      from: 'from' in now ? now.from : undefined,
      to: 'to' in now ? now.to : undefined,
    };
    const own = locale === undefined ? {} : { locale };
    return (
      <div className={s['range']}>
        <FormField label={words.from}>
          {({ id }) => (
            <DateField
              id={id}
              {...own}
              value={range.from}
              max={range.to}
              onChange={(from) => onFilter({ ...range, from })}
            />
          )}
        </FormField>
        <FormField label={words.to}>
          {({ id }) => (
            <DateField
              id={id}
              {...own}
              value={range.to}
              min={range.from}
              onChange={(to) => onFilter({ ...range, to })}
            />
          )}
        </FormField>
      </div>
    );
  }
  const values = 'values' in now ? now.values : [];
  return (
    <Choices role="group" label={name}>
      {kind.map(({ id, title: option }) => (
        <Choice
          key={id}
          type="checkbox"
          checked={values.includes(id)}
          onChange={(on) =>
            onFilter({ values: on ? [...values, id] : values.filter((value) => value !== id) })
          }
        >
          {option}
        </Choice>
      ))}
    </Choices>
  );
}

/**
 * The button in the head of a column that opens its filter. It shows when the column is filtered,
 * and says so in its name. Escape or a press elsewhere closes the panel; the rows change at once.
 */
export function ColumnFilter(props: ColumnFilterProps): ReactNode {
  const { title, filter, onFilter } = props;
  const words = useWords();
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const panel = ref.current;
    if (panel === null) return undefined;
    // Open, the first field has the focus: what is typed next is the filter
    return holdPopover(panel, 'start', (isOpen) => {
      if (isOpen) panel.querySelector('input')?.focus();
    });
  }, []);
  const isOn = isFiltering(filter);
  const name = words.filterBy(title);
  const opener: Record<string, string> = { command: 'toggle-popover', commandfor: id };
  return (
    <span className={s['anchor']}>
      <IconButton
        {...opener}
        className={cx(s['open'], isOn && s['is-on'])}
        icon={<FilterIcon />}
        label={isOn ? words.filteredBy(title) : name}
      />
      <div
        {...AUTO}
        ref={ref}
        className={cx(s['panel'], m['pops'])}
        id={id}
        role="dialog"
        aria-label={name}
      >
        <Fields {...props} name={name} />
        <div className={s['actions']}>
          <Button quiet onClick={() => onFilter(undefined)}>
            {words.clear}
          </Button>
        </div>
      </div>
    </span>
  );
}
