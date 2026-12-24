/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { BackspaceIcon } from '#icons';
import { useRef, useState, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Button } from '../button';
import { lookOf, type LookProps } from '../look';
import {
  CLEARED,
  isCleared,
  press,
  shownText,
  startingAt,
  type CalcKey,
  type CalcState,
} from './calc';
import { formatNumber, keyOf, OPERATOR_SIGNS, shownNumber, waiting } from './calcShown';
import { useLocale, useWords } from './context';
import { KeyButton, KeyPad, KeyRow, type KeyTone } from './keyButton';
import { VisuallyHidden } from './layout';
import type { Words } from './words';

import s from './calculator.module.css';

export type CalculatorProps = LookProps & {
  /** Its name for screen readers. Left out, `Calculator` in the language of the app. */
  label?: string;
  /** The number it starts with, such as what stands in the field it was opened from. */
  defaultValue?: number | string;
  /** Called at each `=` with the result, as a number and as text with all its digits (`"0.3"`). */
  onResult?: (value: number, text: string) => void;
  /** Adds a button that gives the app the number and its text. A sum that waits for `=` is done first. */
  onUse?: (value: number, text: string) => void;
  /** The text of that button. Left out, `Use this number` in the language of the app. */
  useLabel?: string;
  /** The language of the digits, the point and the grouping. Left out, the language of the app. */
  locale?: string;
};

const ROWS: readonly (readonly CalcKey[])[] = [
  ['clear', 'erase', 'percent', 'divide'],
  ['7', '8', '9', 'multiply'],
  ['4', '5', '6', 'subtract'],
  ['1', '2', '3', 'add'],
  ['negate', '0', 'point', 'equals'],
];

type Face = { label: ReactNode; name: string; tone?: KeyTone };

/** A sign on a key. Screen readers hear the name of the key in place of it. */
const sign = (text: string): ReactNode => <span aria-hidden="true">{text}</span>;

/** What stands on each key that is not a digit, and its name. */
function facesOf(words: Words, locale: string): Partial<Record<CalcKey, Face>> {
  return {
    clear: { label: sign('C'), name: words.clear },
    erase: { label: <BackspaceIcon />, name: words.calcErase },
    percent: { label: sign('%'), name: words.calcPercent },
    negate: { label: sign('±'), name: words.calcNegate },
    point: { label: sign(formatNumber('0.', locale).slice(-1)), name: words.calcPoint },
    divide: { label: sign(OPERATOR_SIGNS.divide), name: words.calcDivide, tone: 'strong' },
    multiply: { label: sign(OPERATOR_SIGNS.multiply), name: words.calcMultiply, tone: 'strong' },
    subtract: { label: sign(OPERATOR_SIGNS.subtract), name: words.calcSubtract, tone: 'strong' },
    add: { label: sign(OPERATOR_SIGNS.add), name: words.calcAdd, tone: 'strong' },
    equals: { label: sign('='), name: words.calcEquals, tone: 'accent' },
  };
}

type KeyDown = {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  target: unknown;
  preventDefault: () => void;
  stopPropagation: () => void;
};

/** Puts the focus on the display, unless it is in the calculator already: the keyboard then goes on. */
function focusDisplay(display: HTMLInputElement | null): void {
  const root = display?.closest('[role="group"]');
  if (root?.contains(document.activeElement) !== true) display?.focus({ preventScroll: true });
}

/**
 * A desk calculator: the four sums, percent and the sign, done as each key is pressed, from left to
 * right. Tenths are exact (`0.1 + 0.2` is `0.3`). It takes the keyboard too: digits, `+ - * /`,
 * Enter, Backspace and Escape. Nothing is evaluated from text.
 */
export function Calculator({
  label,
  defaultValue,
  onResult,
  onUse,
  useLabel,
  locale: ownLocale,
  ...look
}: CalculatorProps) {
  const words = useWords();
  const locale = useLocale(ownLocale);
  const [state, setState] = useState(() =>
    defaultValue === undefined ? CLEARED : startingAt(String(defaultValue)),
  );
  const [said, setSaid] = useState('');
  const stateRef = useRef(state);
  const displayRef = useRef<HTMLInputElement>(null);
  const errors = { divide: words.cannotDivideByZero, large: words.tooLargeToShow };
  const textOf = (now: CalcState): string =>
    now.error === undefined ? shownNumber(now, locale) : errors[now.error];
  // Two keys may come before the next draw, so the newest state is kept beside the drawn one
  const go = (next: CalcState, tell: boolean): void => {
    stateRef.current = next;
    setState(next);
    if (tell || next.error !== undefined) setSaid(textOf(next));
  };
  const onKey = (key: CalcKey): void => {
    const next = press(stateRef.current, key);
    go(next, key === 'equals' || key === 'percent');
    if (key === 'equals' && next.error === undefined)
      onResult?.(Number(shownText(next)), shownText(next));
  };
  const use = (): void => {
    const now = stateRef.current;
    const done = now.operator === undefined ? now : press(now, 'equals');
    go(done, done !== now);
    if (done.error === undefined) onUse?.(Number(shownText(done)), shownText(done));
  };
  const onKeyDown = (e: KeyDown): void => {
    const key = e.ctrlKey || e.metaKey || e.altKey ? undefined : keyOf(e.key);
    if (key === undefined) return;
    // Enter on a key or a button presses that one, and Escape with nothing to clear is for what is around
    if (e.key === 'Enter' && e.target instanceof HTMLButtonElement) return;
    if (e.key === 'Escape' && isCleared(stateRef.current)) return;
    e.preventDefault();
    if (e.key === 'Escape') e.stopPropagation();
    onKey(key);
  };
  const faces = facesOf(words, locale);
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- the keys are typed on the display or on a key, which have the focus; the group only hears them
    <div
      {...lookOf(s['calculator'], look)}
      role="group"
      aria-label={label ?? words.calculator}
      onKeyDown={onKeyDown}
    >
      <span className={s['screen']}>
        <span className={s['waiting']}>{waiting(state, locale)}</span>
        <input
          ref={displayRef}
          className={cx(s['display'], state.error === undefined ? undefined : s['is-error'])}
          readOnly
          inputMode="none"
          aria-label={words.calcResult}
          value={textOf(state)}
        />
      </span>
      <KeyPad columns={4}>
        {ROWS.map((keys) => (
          <KeyRow key={keys[0]}>
            {keys.map((key) => (
              <KeyButton
                key={key}
                label={faces[key]?.label ?? key}
                name={faces[key]?.name}
                tone={faces[key]?.tone}
                repeat={key === 'erase'}
                onPress={() => {
                  focusDisplay(displayRef.current);
                  onKey(key);
                }}
              />
            ))}
          </KeyRow>
        ))}
      </KeyPad>
      {onUse === undefined ? null : (
        <Button tone="primary" disabled={state.error !== undefined} onClick={use}>
          {useLabel ?? words.useResult}
        </Button>
      )}
      <VisuallyHidden status>{said}</VisuallyHidden>
    </div>
  );
}
