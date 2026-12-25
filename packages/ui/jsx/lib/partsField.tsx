/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useId, useRef, useState, WRITES_SELECT_VALUE } from '#jsx';

import { cx } from '../../src/dom';
import { takeKey, type ListKeyEvent } from '../listNav';
import { lookOf, type LookProps } from '../look';
import { directionOf } from './dates';
import { FormValue } from './formValue';
import type { FieldEvent } from './input';
import {
  NUMBER_PARTS,
  digitsOf,
  isFull,
  partNamed,
  stepped,
  type Limits,
  type PartName,
  type Piece,
  type Texts,
  type Typing,
} from './typing';

import s from './partsField.module.css';

export type PartLabels = Partial<Record<PartName, string>>;
export type PartsProps = LookProps & {
  /** Given by a `FormField`, whose label then names every part. */
  id?: string;
  'aria-label'?: string | undefined;
  'aria-describedby'?: string | undefined;
  invalid?: boolean;
  required?: boolean;
  disabled?: boolean;
  /** Its name in a form that is sent, with the value as in `value`. */
  name?: string;
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  min?: string | undefined;
  max?: string | undefined;
  /** The names of the parts for screen readers. Else the browser's words in that language. */
  partLabels?: PartLabels;
};

type OwnProps = PartsProps & {
  locale: string;
  typing: Typing;
  /** The digits of the locale, for what is typed in others. */
  digits: (n: number, length: number) => string;
  autoFill?: Partial<Record<PartName, string>> | undefined;
};

type Control = HTMLInputElement | HTMLSelectElement;
const controlsIn = (group: Element | null): Control[] =>
  group === null ? [] : [...group.querySelectorAll<Control>('[data-part]')];
const partOf = (control: Control): PartName => partNamed(control.dataset['part']) ?? 'day';
const controlOf = (e: FieldEvent): Control | undefined =>
  e.currentTarget instanceof HTMLInputElement || e.currentTarget instanceof HTMLSelectElement
    ? e.currentTarget
    : undefined;
const isInMethod = (e: object): boolean => {
  const event = 'nativeEvent' in e ? e.nativeEvent : e;
  return event instanceof InputEvent && event.isComposing;
};

const letters = /* @__PURE__ */ new Intl.Segmenter();
/** What an empty part shows: `dd` and `yyyy`, or in scripts without capitals the word itself. */
function hintOf(name: string, length: number): { hint: string; width: number } {
  const all = Array.from(letters.segment(name), ({ segment }) => segment);
  if (name.toUpperCase() !== name.toLowerCase())
    return { hint: (all[0] ?? '').toLowerCase().repeat(length), width: length };
  // A Chinese letter is as wide as two digits
  const wide = /\p{scx=Han}|\p{scx=Hangul}|\p{scx=Hiragana}|\p{scx=Katakana}/u;
  const width = all.reduce((sum, letter) => sum + (wide.test(letter) ? 2 : 0.8), 0);
  return { hint: name, width: Math.max(length, Math.ceil(width)) };
}

/**
 * A date or a time, part by part, in the order of a language and not of the browser. Each part is a
 * field of its own: every screen reader and every phone keyboard knows those.
 */
export function PartsField(props: OwnProps) {
  const { id: given, locale, typing, digits, value, onChange, min, max, partLabels, name } = props;
  const { invalid = false, required = false, disabled = false, 'aria-label': label } = props;
  const { size, accent, className, style } = props;
  const ownId = useId();
  const id = given ?? ownId;
  const groupRef = useRef<HTMLSpanElement>(null);
  /** What is typed so far, and the value it comes to. Another value from outside takes its place. */
  const [typed, setTyped] = useState<{ value: string | undefined; texts: Texts; isPast?: true }>({
    value: undefined,
    texts: {},
  });
  /** While something is typed, an unfinished date is not yet a wrong one. */
  const [isLeft, setIsLeft] = useState(true);
  // What was typed before another value came from outside does not come back with its value. Only
  // a value that changes counts: hono draws the typed texts first and the new value after
  // (Seen while drawing, not after: by then the next key may have been typed.)
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    if (typed.value !== value)
      setTyped((now) =>
        now.value === value || now.isPast === true ? now : { ...now, isPast: true },
      );
  }
  const isOwn = typed.value === value && typed.isPast !== true;
  const texts = isOwn ? typed.texts : value === undefined ? {} : typing.textsOf(value);
  const wordOf = (part: PartName): string =>
    texts[part] ?? (part === 'dayPeriod' ? 'am' : typing.start[part]) ?? '';
  /** The part the typing went on to. Its text stays selected until something is typed there. */
  const nextRef = useRef<Control | undefined>(undefined);
  useEffect(() => {
    // hono/jsx does not write the value of a <select>
    controlsIn(groupRef.current).forEach((el) => {
      if (el instanceof HTMLSelectElement) el.value = wordOf(partOf(el));
    });
    // hono/jsx draws twice after a part is typed, and writing the value again drops the selection:
    // the next digit would then be put after the old ones, and thrown away
    const next = nextRef.current;
    if (next instanceof HTMLInputElement && next === document.activeElement) next.select();
  });

  const names = new Intl.DisplayNames(locale, { type: 'dateTimeField' });
  const nameOf = (part: PartName): string => partLabels?.[part] ?? names.of(part) ?? part;
  const read = (): Texts =>
    Object.fromEntries(controlsIn(groupRef.current).map((el) => [partOf(el), el.value]));
  const report = (): void => {
    const now = read();
    const next = typing.valueOf(now);
    setTyped({ value: next, texts: now });
    onChange(next);
  };
  const go = (from: Control, by: 1 | -1): void => {
    const all = controlsIn(groupRef.current);
    const to = all[all.indexOf(from) + by];
    to?.focus();
    nextRef.current = to;
  };

  const type = (e: FieldEvent, isDone: boolean): void => {
    const input = controlOf(e);
    if (input === undefined) return;
    nextRef.current = undefined;
    const limits = typing.limits[partOf(input)];
    if (limits === undefined || !isDone) {
      if (limits === undefined) report();
      return;
    }
    const clean = digitsOf(input.value)
      .slice(0, limits.length)
      .map((n) => digits(n, 1))
      .join('');
    if (input.value !== clean) input.value = clean;
    report();
    if (isFull(clean, limits)) go(input, 1);
  };
  const step = (input: Control, by: 1 | -1, limits: Limits): void => {
    const part = partOf(input);
    const next = stepped(input.value, by, typing.start[part], limits);
    input.value = digits(next, limits.length === 2 && part !== 'year' ? 2 : 1);
    report();
    if (input instanceof HTMLInputElement) input.select();
  };
  const onKeyDown = (e: ListKeyEvent & FieldEvent): void => {
    const input = controlOf(e);
    if (input === undefined || e.altKey || e.ctrlKey || e.metaKey) return;
    const limits = typing.limits[partOf(input)];
    if (limits === undefined) return;
    if (e.key === 'Backspace' && input.value === '') go(input, -1);
    else if (e.key === 'ArrowUp') step(input, 1, limits);
    else if (e.key === 'ArrowDown') step(input, -1, limits);
    else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.shiftKey) {
      const isBack = (e.key === 'ArrowLeft') === (typing.pieces.direction === 'ltr');
      go(input, isBack ? -1 : 1);
    } else return;
    takeKey(e);
  };
  const leave = (e: { relatedTarget?: unknown }): void => {
    const now = read();
    const next = typing.valueOf(now);
    // `4` becomes `04`, and 平成31年5月 becomes 令和1年5月
    if (next !== undefined) setTyped({ value: next, texts: typing.textsOf(next) });
    setIsLeft(
      !(e.relatedTarget instanceof Node && groupRef.current?.contains(e.relatedTarget) === true),
    );
  };
  const paste = (e: { clipboardData: unknown; preventDefault: () => void }): void => {
    const text = e.clipboardData instanceof DataTransfer ? e.clipboardData.getData('text') : '';
    const next = typing.valueOf(typing.textsOf(text.trim()));
    if (next !== text.trim()) return;
    e.preventDefault();
    onChange(next);
  };

  const isTyped = NUMBER_PARTS.some((part) => (texts[part] ?? '') !== '');
  const isWrong =
    value === undefined
      ? isTyped && isLeft
      : (min !== undefined && value < min) || (max !== undefined && value > max);
  const all = [typing.pieces.before, typing.pieces.numbers, typing.pieces.after];
  const firstPart = all.flat().find((piece) => 'part' in piece)?.part;
  const draw = (piece: Piece, i: number) => {
    if ('sign' in piece)
      return (
        <span key={`sign-${String(i)}`} className={s['sign']} aria-hidden="true">
          {piece.sign}
        </span>
      );
    const { part } = piece;
    const partId = part === firstPart ? id : `${id}-${part}`;
    const title = nameOf(part);
    const shared = {
      id: partId,
      'data-part': part,
      'aria-label': label === undefined ? title : `${title} ${label}`,
      'aria-labelledby':
        given === undefined || label !== undefined ? undefined : `${partId} ${given}-label`,
      'aria-describedby': part === firstPart ? props['aria-describedby'] : undefined,
      'aria-invalid': invalid || isWrong ? ('true' as const) : undefined,
      disabled,
      onBlur: leave,
    };
    const choices = typing.choices[part];
    if (choices !== undefined)
      return (
        <select
          key={part}
          {...shared}
          className={s['part']}
          value={wordOf(part)}
          onChange={(e: FieldEvent) => type(e, true)}
        >
          {choices.map((choice) => (
            <option
              key={choice.id}
              value={choice.id}
              // React and Preact mark it themselves, and React warns when a caller does
              selected={WRITES_SELECT_VALUE ? undefined : choice.id === wordOf(part)}
            >
              {choice.title}
            </option>
          ))}
        </select>
      );
    const { hint, width } = hintOf(title, typing.limits[part]?.length ?? 2);
    return (
      <input
        key={part}
        {...shared}
        className={s['part']}
        style={{ width: `${String(width)}ch` }}
        type="text"
        inputMode="numeric"
        autoComplete={props.autoFill?.[part] ?? 'off'}
        required={required}
        placeholder={hint}
        value={texts[part] ?? ''}
        onInput={(e: FieldEvent) => type(e, !isInMethod(e))}
        onCompositionEnd={(e: FieldEvent) => type(e, true)}
        onKeyDown={onKeyDown}
        onPaste={paste}
        onFocus={(e: FieldEvent) => {
          setIsLeft(false);
          const input = controlOf(e);
          if (input instanceof HTMLInputElement) input.select();
        }}
      />
    );
  };
  return (
    <span
      ref={groupRef}
      {...lookOf(
        cx(s['parts'], (invalid || isWrong) && s['is-invalid'], disabled && s['is-disabled']),
        { size, accent, className, style },
      )}
      role="group"
      lang={locale}
      dir={directionOf(locale)}
      aria-label={label}
      aria-labelledby={given === undefined || label !== undefined ? undefined : `${given}-label`}
    >
      {typing.pieces.before.map(draw)}
      <span className={s['numbers']} dir={typing.pieces.direction}>
        {typing.pieces.numbers.map(draw)}
      </span>
      {typing.pieces.after.map(draw)}
      <FormValue name={name} value={value ?? ''} disabled={disabled} />
    </span>
  );
}
