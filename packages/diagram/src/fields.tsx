/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useRef } from '#jsx';
import {
  Choice,
  ColorPlane,
  ColorPopover,
  ColorSlider,
  ColorSwatches,
  Select,
  TextField,
  type ColorSwatch,
} from '#soroe-ui';

import { valueOf, type FieldEvent } from './events';

import s from './panel.module.css';

export type NumberRowProps = {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
};

/** The field in its label: the part of Soroe UI passes no `ref` on in every framework. */
const fieldIn = (label: HTMLElement | null): HTMLInputElement | null =>
  label?.querySelector('input') ?? null;

const shown = (value: number): string => String(Math.round(value * 100) / 100);

/** A number with its name before it. What is typed counts at once; an empty field changes nothing. */
export function NumberRow({ label, value, onChange, min, max, step = 1, unit }: NumberRowProps) {
  const ref = useRef<HTMLLabelElement>(null);
  // Set here and not drawn, so that a draw in between does not take away a half-typed number
  useEffect(() => {
    const field = fieldIn(ref.current);
    if (field === null) return;
    // Empty is 0 as a number; hono/jsx draws the field empty, as it knows no `defaultValue`
    const isEmpty = field.value === '' && field !== field.ownerDocument.activeElement;
    if (isEmpty || Number(field.value) !== Number(shown(value))) field.value = shown(value);
  }, [value]);
  return (
    <label ref={ref} className={s['row']}>
      <span className={s['name']}>{label}</span>
      <TextField
        className={s['number']}
        type="number"
        after={unit}
        min={min}
        max={max}
        step={step}
        defaultValue={shown(value)}
        onInput={(event: FieldEvent) => {
          const typed = valueOf(event);
          const next = Number(typed);
          if (typed === '' || !Number.isFinite(next)) return;
          onChange(Math.min(max ?? Infinity, Math.max(min ?? -Infinity, next)));
        }}
        onBlur={() => {
          const field = fieldIn(ref.current);
          if (field !== null) field.value = shown(value);
        }}
      />
    </label>
  );
}

export type TextRowProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Whether nothing is a value too. */
  mayBeEmpty?: boolean;
  /** The id of a `datalist` with what is offered. */
  list?: string;
};

/** A name with what it is called before it. An empty field changes nothing, unless it `mayBeEmpty`. */
export function TextRow({ label, value, onChange, mayBeEmpty = false, list }: TextRowProps) {
  const ref = useRef<HTMLLabelElement>(null);
  useEffect(() => {
    const field = fieldIn(ref.current);
    if (field !== null && field !== field.ownerDocument.activeElement) field.value = value;
  }, [value]);
  return (
    <label ref={ref} className={s['row']}>
      <span className={s['name']}>{label}</span>
      <TextField
        className={s['words']}
        list={list}
        defaultValue={value}
        onInput={(event: FieldEvent) => {
          const typed = valueOf(event).trim();
          if (typed !== '' || mayBeEmpty) onChange(typed);
        }}
        onBlur={() => {
          const field = fieldIn(ref.current);
          if (field !== null) field.value = value;
        }}
      />
    </label>
  );
}

export type ColorRowProps = {
  label: string;
  /** Nothing is no color at all, where that is allowed. */
  value: string | undefined;
  /** What it becomes when it is switched on. Left out, there is always a color. */
  standard?: string;
  onChange: (value: string | undefined) => void;
  swatches: readonly ColorSwatch[];
  swatchesLabel: string;
};

/** A color, with a check mark before it where there may be none. */
export function ColorRow(props: ColorRowProps) {
  const { label, value, standard, onChange, swatches, swatchesLabel } = props;
  return (
    <div className={s['row']}>
      {standard === undefined ? (
        <span className={s['name']}>{label}</span>
      ) : (
        <span className={s['name']}>
          <Choice
            type="checkbox"
            checked={value !== undefined}
            onChange={(on: boolean) => onChange(on ? standard : undefined)}
          >
            {label}
          </Choice>
        </span>
      )}
      {value === undefined ? null : (
        <ColorPopover label={label} value={value} align="end" onChange={onChange}>
          <ColorPlane />
          <ColorSlider channel="hue" />
          <ColorSwatches label={swatchesLabel} swatches={swatches} />
        </ColorPopover>
      )}
    </div>
  );
}

export type ChooseRowProps = {
  label: string;
  value: string;
  options: readonly (readonly [value: string, title: string])[];
  onChange: (value: string) => void;
};

/** One of a few, with its name before it. */
export function ChooseRow({ label, value, options, onChange }: ChooseRowProps) {
  return (
    <label className={s['row']}>
      <span className={s['name']}>{label}</span>
      <span className={s['choose']}>
        <Select value={value} onChange={(event: FieldEvent) => onChange(valueOf(event))}>
          {options.map(([name, title]) => (
            <option key={name} value={name}>
              {title}
            </option>
          ))}
        </Select>
      </span>
    </label>
  );
}
