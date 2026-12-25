/** The calculator of Soroe UI without its screen: decimal numbers, the keys, and what is shown. */
import { describe, expect, test } from 'bun:test';

import {
  CLEARED,
  press,
  pressAll,
  shownText,
  startingAt,
  type CalcKey,
} from '../../../packages/ui/jsx/lib/calc';
import { formatNumber, keyOf, shownNumber, waiting } from '../../../packages/ui/jsx/lib/calcShown';
import {
  add,
  divide,
  multiply,
  parse,
  round,
  subtract,
  toText,
  wholeDigits,
  ZERO,
  type Decimal,
} from '../../../packages/ui/jsx/lib/decimal';
import { en } from '../../../packages/ui/jsx/lib/words';
import { ja } from '../../../packages/ui/jsx/lib/wordsJa';
import { zhHans } from '../../../packages/ui/jsx/lib/wordsZhHans';

const num = (text: string): Decimal => {
  const value = parse(text);
  if (value === undefined) throw new Error(`not a number: ${text}`);
  return value;
};

const SIGNS: Record<string, CalcKey> = {
  '+': 'add',
  '-': 'subtract',
  '*': 'multiply',
  '/': 'divide',
  '.': 'point',
  '=': 'equals',
  '%': 'percent',
  n: 'negate',
  '<': 'erase',
  c: 'clear',
};
/** `2+3*4=` as keys. `n` is the sign key, `<` erases and `c` clears. */
const keys = (typed: string): CalcKey[] => typed.split('').map((c) => SIGNS[c] ?? (c as CalcKey));
const after = (typed: string): string => {
  const state = pressAll(keys(typed));
  return state.error ?? shownText(state);
};

describe('decimal numbers', () => {
  test('are read and written without an exponent', () => {
    expect(['7', '-12.50', '3.', '0.05', '-0.05', '000'].map((text) => toText(num(text)))).toEqual([
      '7',
      '-12.5',
      '3',
      '0.05',
      '-0.05',
      '0',
    ]);
    expect(['', '-', '.5', '1e3', '1,000', ' 1', '1.2.3'].map(parse)).toEqual(
      Array.from({ length: 7 }, () => undefined),
    );
  });
  test('add, subtract and multiply without an error in the last place', () => {
    expect(toText(add(num('0.1'), num('0.2')))).toBe('0.3');
    expect(toText(subtract(num('0.3'), num('0.1')))).toBe('0.2');
    expect(toText(multiply(num('1.1'), num('1.1')))).toBe('1.21');
    expect(toText(multiply(num('0.5'), num('20')))).toBe('10');
    expect(add(num('5'), num('-5'))).toBe(ZERO);
  });
  test('divide to 30 digits, and not by zero', () => {
    expect(toText(divide(num('1'), num('3')) ?? ZERO)).toBe(`0.${'3'.repeat(30)}`);
    expect(toText(divide(num('2'), num('3')) ?? ZERO)).toBe(`0.${'6'.repeat(29)}7`);
    expect(toText(divide(num('10'), num('4')) ?? ZERO)).toBe('2.5');
    expect(toText(divide(num('-1'), num('8')) ?? ZERO)).toBe('-0.125');
    expect(divide(num('1'), ZERO)).toBeUndefined();
  });
  test('round a half away from zero', () => {
    expect(
      ['1.25', '-1.25', '1.24', '999.5', '0.0126'].map((t) => toText(round(num(t), 2))),
    ).toEqual(['1.3', '-1.3', '1.2', '1000', '0.013']);
    expect(toText(round(num('123456'), 2))).toBe('120000');
    expect(toText(round(num('12'), 5))).toBe('12');
  });
  test('count the digits before the point', () => {
    expect(['0', '0.05', '9.99', '10', '123456.7'].map((t) => wholeDigits(num(t)))).toEqual([
      1, 1, 1, 2, 6,
    ]);
  });
});

describe('the keys of the calculator', () => {
  test('do each sum when the next key is pressed, from left to right', () => {
    expect(after('2+3*4=')).toBe('20');
    expect(after('10/4=')).toBe('2.5');
    expect(after('7n-2=')).toBe('-9');
    expect(after('2+-3=')).toBe('-1');
  });
  test('keep tenths exact, and more digits than are shown', () => {
    expect(after('0.1+0.2=')).toBe('0.3');
    expect(after('0.1*3=')).toBe('0.3');
    expect(after('1.10+1.90=')).toBe('3');
    expect(after('1/3=')).toBe('0.333333333333');
    expect(after('1/3*3=')).toBe('1');
    expect(after('2/3=')).toBe('0.666666666667');
  });
  test('show at most 12 places after the point, and keep the rest', () => {
    expect(after('1/999999999999=')).toBe('0.000000000001');
    expect(after('1/3/1000=')).toBe('0.000333333333');
    expect(after('0.00000000001/100=')).toBe('0');
    expect(after('0.00000000001/100=*100=')).toBe('0.00000000001');
    expect(waiting(pressAll(keys('1/999999999999+')), 'en')).toBe('0.000000000001 +');
  });
  test('say why there is no number, until C', () => {
    expect(after('1/0=')).toBe('divide');
    expect(after('1/0+')).toBe('divide');
    expect(after('999999999999*10=')).toBe('large');
    expect(after('999999999999+1=')).toBe('large');
    expect(after('999999999999*10+')).toBe('large');
    expect(after('1/0=5+n.<%=')).toBe('divide');
    expect(after('1/0=c5')).toBe('5');
    expect(after('999999999999+0.4=')).toBe('999999999999');
  });
  test('repeat the last sum at another =', () => {
    expect(after('2+3==')).toBe('8');
    expect(after('5+=')).toBe('10');
    expect(after('2*=')).toBe('4');
    expect(after('7=')).toBe('7');
    expect(after('2*3===')).toBe('54');
  });
  test('take a percent of what waits for plus and minus, else a hundredth', () => {
    expect(after('200+10%=')).toBe('220');
    expect(after('200-10%=')).toBe('180');
    expect(after('50%')).toBe('0.5');
    expect(after('200*10%=')).toBe('20');
  });
  test('type a number as a person does', () => {
    expect(after('0005')).toBe('5');
    expect(after('..5')).toBe('0.5');
    expect(after('12.50')).toBe('12.50');
    expect(after('12.50<<')).toBe('12.');
    expect(after('7<')).toBe('0');
    expect(after('7n<')).toBe('0');
    expect(after('5nn')).toBe('5');
    expect(after('0n5')).toBe('-5');
    expect(after('1234567890123')).toBe('123456789012');
    expect(after('2+3=<')).toBe('5');
    expect(after('2+3=n')).toBe('-5');
    expect(after('9+1=5')).toBe('5');
    expect(after('9+1=.5')).toBe('0.5');
    expect(after('2+3=7==')).toBe('7');
    expect(after('6+.5=')).toBe('6.5');
  });
  test('start with a number, when it is one that can be shown', () => {
    expect(shownText(startingAt('1200'))).toBe('1200');
    expect(shownText(press(startingAt('1200'), '5'))).toBe('5');
    expect(shownText(startingAt('0.1234567890123'))).toBe('0.123456789012');
    expect([startingAt('abc'), startingAt('1e21'), startingAt('1234567890123')]).toEqual([
      CLEARED,
      CLEARED,
      CLEARED,
    ]);
  });
});

describe('what the calculator shows', () => {
  test('is the number in the way of a language, as it was typed', () => {
    expect(formatNumber('-1234567.50', 'en')).toBe('-1,234,567.50');
    expect(formatNumber('-1234567.50', 'de-DE')).toBe('-1.234.567,50');
    expect(formatNumber('12.', 'en')).toBe('12.');
    expect(formatNumber('0', 'ja')).toBe('0');
    expect(formatNumber('1234.05', 'ar-EG')).toBe('١٬٢٣٤٫٠٥');
    expect(shownNumber(pressAll(keys('1000*3=')), 'en')).toBe('3,000');
    expect(shownNumber(pressAll(keys('1/0=')), 'en')).toBe('');
  });
  test('has what waits for its right side in a line above', () => {
    expect(waiting(CLEARED, 'en')).toBe('');
    expect(waiting(pressAll(keys('1200*')), 'en')).toBe('1,200 ×');
    expect(waiting(pressAll(keys('1/3-')), 'en')).toBe('0.333333333333 −');
    expect(waiting(pressAll(keys('1+2=')), 'en')).toBe('');
  });
  test('knows the keys of a keyboard', () => {
    const typed = [
      '7',
      '+',
      '-',
      '*',
      'x',
      '/',
      '.',
      ',',
      '=',
      'Enter',
      '%',
      'Backspace',
      'Escape',
    ];
    expect(typed.map(keyOf)).toEqual([
      '7',
      'add',
      'subtract',
      'multiply',
      'multiply',
      'divide',
      'point',
      'point',
      'equals',
      'equals',
      'percent',
      'erase',
      'clear',
    ]);
    expect(['Delete', 'c', 'F9'].map(keyOf)).toEqual(['clear', 'clear', 'negate']);
    expect(['a', 'Tab', 'toString', 'constructor', '10', ' '].map(keyOf)).toEqual(
      Array.from({ length: 6 }, () => undefined),
    );
  });
  test('has its words in the three languages', () => {
    expect([en.calculator, ja.calculator, zhHans.calculator]).toEqual([
      'Calculator',
      '電卓',
      '计算器',
    ]);
    expect([en.cannotDivideByZero, ja.cannotDivideByZero, zhHans.cannotDivideByZero]).toEqual([
      'Cannot divide by zero',
      '0 では割れません',
      '不能除以 0',
    ]);
  });
});
