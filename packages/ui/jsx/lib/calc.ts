/**
 * The calculator without its screen: a state and what each key makes of it. It works as a desk
 * calculator does: each operator is done when the next one is pressed, from left to right
 * (`2 + 3 × 4 =` is 20). Nothing is evaluated from text, and there is no `eval`.
 */
import {
  add,
  divide,
  INTERNAL,
  multiply,
  negate,
  parse,
  round,
  toShow,
  SHOWN,
  subtract,
  toText,
  wholeDigits,
  ZERO,
  type Decimal,
} from './decimal';

export type CalcOperator = 'add' | 'subtract' | 'multiply' | 'divide';
type CalcDigit = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9';
export type CalcKey =
  | CalcDigit
  | CalcOperator
  | 'point'
  | 'equals'
  | 'clear'
  | 'erase'
  | 'negate'
  | 'percent';

/** Why there is no number: a division by zero, or more digits before the point than can be shown. */
type CalcError = 'divide' | 'large';

export type CalcState = {
  /** What is being typed, as it was typed: `12.`, `-0.50`. Undefined while a result is shown. */
  entry: string | undefined;
  /** The number that is shown while nothing is being typed. */
  value: Decimal;
  /** The left side of the operator that waits, and that operator. */
  stored: Decimal | undefined;
  operator: CalcOperator | undefined;
  /** Whether the operator that waits has got its right side yet. */
  given: boolean;
  /** What another `=` does again: `2 + 3 = =` is 8. */
  again: { operator: CalcOperator; by: Decimal } | undefined;
  error: CalcError | undefined;
};

export const CLEARED: CalcState = {
  entry: undefined,
  value: ZERO,
  stored: undefined,
  operator: undefined,
  given: false,
  again: undefined,
  error: undefined,
};

const DIGIT = /^\d$/u;
const OPERATORS = new Set<string>(['add', 'subtract', 'multiply', 'divide']);
const isOperator = (key: CalcKey): key is CalcOperator => OPERATORS.has(key);

/** Whether `clear` would change nothing that can be seen or that waits. */
export const isCleared = (state: CalcState): boolean =>
  state.entry === undefined &&
  state.value.digits === 0n &&
  state.operator === undefined &&
  state.again === undefined &&
  state.error === undefined;

/** A calculator that starts with a number in its display. Cleared for what is no number or too long. */
export function startingAt(text: string): CalcState {
  const value = parse(text);
  if (value === undefined || wholeDigits(value) > SHOWN) return CLEARED;
  return { ...CLEARED, value: round(value, SHOWN) };
}

/** The number that stands in the display, whether typed or worked out. */
const current = (state: CalcState): Decimal =>
  state.entry === undefined ? state.value : (parse(state.entry) ?? ZERO);

function apply(operator: CalcOperator, a: Decimal, b: Decimal): Decimal | CalcError {
  if (operator === 'divide') return divide(a, b) ?? 'divide';
  const done = { add, subtract, multiply }[operator](a, b);
  const kept = round(done, INTERNAL);
  return wholeDigits(round(kept, SHOWN)) > SHOWN ? 'large' : kept;
}

/** A result in the display, or the error that takes its place until `clear`. */
function result(
  state: CalcState,
  outcome: Decimal | CalcError,
  rest: Partial<CalcState>,
): CalcState {
  if (typeof outcome === 'string') return { ...CLEARED, error: outcome };
  if (wholeDigits(round(outcome, SHOWN)) > SHOWN) return { ...CLEARED, error: 'large' };
  return { ...state, entry: undefined, value: outcome, ...rest };
}

function typed(state: CalcState, digit: string): CalcState {
  const before = state.entry ?? '';
  if (before.replaceAll(/\D/gu, '').length >= SHOWN) return state;
  const entry = before === '0' || before === '-0' ? before.replace('0', digit) : before + digit;
  // A number typed after a result starts a new sum
  const fresh = state.entry === undefined && state.operator === undefined;
  return {
    ...state,
    entry,
    given: true,
    ...(fresh ? { stored: undefined, again: undefined } : {}),
  };
}

function point(state: CalcState): CalcState {
  if (state.entry?.includes('.') === true) return state;
  const started = state.entry === undefined ? typed(state, '0') : state;
  return { ...started, entry: `${started.entry ?? '0'}.` };
}

function erased(state: CalcState): CalcState {
  if (state.entry === undefined) return state;
  const entry = state.entry.slice(0, -1);
  return { ...state, entry: entry === '' || entry === '-' ? '0' : entry };
}

function negated(state: CalcState): CalcState {
  if (state.entry === undefined) return { ...state, value: negate(state.value) };
  const entry = state.entry.startsWith('-') ? state.entry.slice(1) : `-${state.entry}`;
  return { ...state, entry };
}

/** Of what waits on the left for plus and minus (`200 + 10 %` is 220), else a hundredth. */
function percent(state: CalcState): CalcState {
  const hundredth = multiply(current(state), { digits: 1n, scale: 2 });
  const of =
    state.stored !== undefined && (state.operator === 'add' || state.operator === 'subtract')
      ? multiply(state.stored, hundredth)
      : hundredth;
  return result(state, round(of, INTERNAL), { given: true });
}

function operated(state: CalcState, operator: CalcOperator): CalcState {
  const right = current(state);
  const left =
    state.operator !== undefined && state.stored !== undefined && state.given
      ? apply(state.operator, state.stored, right)
      : right;
  const next = result(state, left, { operator, given: false, again: undefined });
  return next.error === undefined ? { ...next, stored: next.value } : next;
}

function equalled(state: CalcState): CalcState {
  const shown = current(state);
  const done = { stored: undefined, operator: undefined, given: false };
  if (state.operator !== undefined && state.stored !== undefined) {
    const { operator } = state;
    return result(state, apply(operator, state.stored, shown), {
      ...done,
      again: { operator, by: shown },
    });
  }
  if (state.again === undefined) return result(state, shown, done);
  return result(state, apply(state.again.operator, shown, state.again.by), done);
}

/** The state after a key. After an error only `clear` does anything. */
export function press(state: CalcState, key: CalcKey): CalcState {
  if (key === 'clear') return CLEARED;
  if (state.error !== undefined) return state;
  if (DIGIT.test(key)) return typed(state, key);
  if (isOperator(key)) return operated(state, key);
  if (key === 'point') return point(state);
  if (key === 'erase') return erased(state);
  if (key === 'negate') return negated(state);
  return key === 'percent' ? percent(state) : equalled(state);
}

/** The display as plain text with `.` as the point: what was typed, or the result in 12 digits. */
export const shownText = (state: CalcState): string => state.entry ?? toText(toShow(state.value));

/** All the keys of a sum, one after the other, from a cleared calculator. */
export const pressAll = (keys: readonly CalcKey[], from: CalcState = CLEARED): CalcState =>
  keys.reduce(press, from);
