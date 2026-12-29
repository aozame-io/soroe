/** Reads and writes single declarations. A value here holds its `!important`. */
import { splitOutside } from './specificity';

export type Declared = readonly [prop: string, value: string];

const IMPORTANT = /\s*!\s*important\s*$/iu;

export const isImportant = (value: string): boolean => IMPORTANT.test(value);

/** What is written, with shorthands as shorthands: a list of the longhands would be four times as long. */
export const declarationsOf = (style: CSSStyleDeclaration): Declared[] =>
  splitOutside(style.cssText, ';').flatMap((line) => {
    const colon = line.indexOf(':');
    return colon === -1 ? [] : [[line.slice(0, colon).trim(), line.slice(colon + 1).trim()]];
  });

export function readValue(style: CSSStyleDeclaration, prop: string): string | undefined {
  const value = style.getPropertyValue(prop).trim();
  if (value === '') return undefined;
  return style.getPropertyPriority(prop) === '' ? value : `${value} !important`;
}

export function writeValue(
  style: CSSStyleDeclaration,
  prop: string,
  value: string | undefined,
): void {
  if (value === undefined) style.removeProperty(prop);
  else style.setProperty(prop, value.replace(IMPORTANT, ''), isImportant(value) ? 'important' : '');
}

/** Whether the browser takes it. */
export const isValid = (prop: string, value: string): boolean => {
  const bare = value.replace(IMPORTANT, '').trim();
  return bare !== '' && (prop.startsWith('--') || CSS.supports(prop, bare));
};

const SIDES = [
  ['start-start-radius', 'top-left-radius'],
  ['start-end-radius', 'top-right-radius'],
  ['end-start-radius', 'bottom-left-radius'],
  ['end-end-radius', 'bottom-right-radius'],
  ['inset-block-start', 'top'],
  ['inset-block-end', 'bottom'],
  ['inset-inline-start', 'left'],
  ['inset-inline-end', 'right'],
  ['block-start', 'top'],
  ['block-end', 'bottom'],
  ['inline-start', 'left'],
  ['inline-end', 'right'],
  ['inline-size', 'width'],
  ['block-size', 'height'],
] as const;

/** `padding-inline-start` and `padding-left` set the same thing, in a text from left to right. */
function sideOf(name: string): string {
  const [logical, physical] = SIDES.find(([part]) => name.includes(part)) ?? ['', ''];
  return name.replace(logical, physical);
}

const longhands = new Map<string, readonly string[]>();

/** What a declaration of `prop` sets: four things for `margin`. */
export function longhandsOf(prop: string): readonly string[] {
  if (prop.startsWith('--')) return [prop];
  const known = longhands.get(prop);
  if (known !== undefined) return known;
  const { style } = document.createElement('i');
  style.setProperty(prop, 'inherit');
  const names = Array.from({ length: style.length }, (_, i) => style.item(i));
  const found = (names.length === 0 ? [prop] : names).map(sideOf);
  longhands.set(prop, found);
  return found;
}

/** The variables that a value names. */
export const variablesIn = (value: string): string[] =>
  [...value.matchAll(/var\(\s*(?<name>--[^\s,)]+)/gu)].map((m) => m.groups?.['name'] ?? '');
