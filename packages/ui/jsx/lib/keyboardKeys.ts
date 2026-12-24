/**
 * The keys of the on-screen keyboard, as data: what an app writes for a layout of its own. A layout
 * has one or more planes (letters, capitals, signs), each a list of rows.
 */
import type { ReactNode } from '#jsx';

import type { KeyTone } from './keyButton';

export type KeyboardKeyParts = {
  /** What it types. */
  type?: string;
  /** `backspace` takes away the selection or one character, and repeats while held. `enter` ends the entry. */
  act?: 'backspace' | 'enter';
  /** Changes the character before the caret to what stands here for it: `{ か: 'が' }`. */
  change?: Readonly<Record<string, string>>;
  /** The plane it shows. */
  to?: string;
  /** With `to`: the plane before comes back after one character, as with a shift key. */
  once?: boolean;
  /** With `to`: drawn and named as the key for capitals. */
  shift?: boolean;
  /** For a key that is on, such as the shift key on the plane of the capitals. */
  pressed?: boolean;
  /** What stands on it. Without one, what it types. */
  label?: ReactNode;
  /** What a screen reader says, where the label is not enough: `Comma`. */
  name?: string;
  /** How many columns wide. */
  span?: number;
  tone?: KeyTone;
};

/** A character to type, or a key in parts. `''` and a key that does nothing leave a gap. */
export type KeyboardKey = string | KeyboardKeyParts;

export type KeyboardLayout = {
  /** The language of the keys, for screen readers: `ja`. */
  lang?: string;
  /** The rows of each plane, by its name. The first one is shown first. */
  planes: Readonly<Record<string, readonly (readonly KeyboardKey[])[]>>;
};

const BACK: KeyboardKey = { act: 'backspace' };
/** The characters of a text, one by one. */
export const lettersOf = (text: string): string[] => text.match(/./gsu) ?? [];
const row = lettersOf;

/** Digits alone, as for a PIN. */
export const numberKeys: KeyboardLayout = {
  planes: { digits: [row('123'), row('456'), row('789'), ['', '0', BACK]] },
};

/** Digits and a decimal point, as for an amount. */
export const decimalKeys: KeyboardLayout = {
  planes: { digits: [row('123'), row('456'), row('789'), ['.', '0', BACK]] },
};

const SIGNS: Readonly<Record<string, string>> = {
  ',': 'Comma',
  '.': 'Period',
  '@': 'At sign',
  '#': 'Number sign',
  $: 'Dollar sign',
  '%': 'Percent',
  '&': 'Ampersand',
  '-': 'Hyphen',
  '+': 'Plus',
  '(': 'Opening parenthesis',
  ')': 'Closing parenthesis',
  '/': 'Slash',
  _: 'Underscore',
  '"': 'Quotation mark',
  "'": 'Apostrophe',
  ':': 'Colon',
  ';': 'Semicolon',
  '!': 'Exclamation mark',
  '?': 'Question mark',
};
/** Signs get a name: many screen readers say nothing for a key that is only `.`. */
const signs = (keys: string): KeyboardKey[] =>
  row(keys).map((type) => ({ type, name: SIGNS[type] ?? type }));

const wide = (keys: KeyboardKey[], shift: KeyboardKey): KeyboardKey[] => [
  shift,
  ...keys,
  { ...BACK, span: 1.5 },
];
const lastRow = (to: string, label: string, name: string): KeyboardKey[] => [
  { to, label, name, span: 2, tone: 'strong' },
  ...signs(','),
  { type: ' ', label: 'space', span: 4 },
  ...signs('.'),
  { act: 'enter', span: 2 },
];
const toSigns = lastRow('signs', '123', '123, digits and signs');

/** The Latin letters in the QWERTY order, with a plane of capitals and one of digits and signs. */
export const latinKeys: KeyboardLayout = {
  lang: 'en',
  planes: {
    letters: [
      row('qwertyuiop'),
      row('asdfghjkl'),
      wide(row('zxcvbnm'), { to: 'capitals', once: true, shift: true, span: 1.5 }),
      toSigns,
    ],
    capitals: [
      row('QWERTYUIOP'),
      row('ASDFGHJKL'),
      wide(row('ZXCVBNM'), { to: 'letters', shift: true, pressed: true, span: 1.5 }),
      toSigns,
    ],
    signs: [
      row('1234567890'),
      signs('@#$%&-+()/'),
      wide(signs('_"\':;!?'), { span: 1.5 }),
      lastRow('letters', 'ABC', 'ABC, letters'),
    ],
  },
};
