/** How the things of a page look by its rules. What is written in the drawing stays: only the drawn things are other ones. */
import { colorOf } from '../file/color';
import { flag, numberOf } from '../file/find';
import {
  LOOK,
  plain,
  type Line,
  type Look,
  type Page,
  type Shape,
  type TextLook,
  type Thing,
} from '../model';
import { MOST_RULES, type Rule, type RuleSign } from '../rule';

type Rules = NonNullable<Page['rules']>;

/** What a thing has under a name; nothing and an empty text are the same. */
function valueIn(thing: Thing, name: string): string {
  if (name === 'label') return plain(thing.text);
  if (name === 'link') return thing.link ?? '';
  if (name === 'tooltip') return thing.tooltip ?? '';
  return thing.data?.find((one) => one.name === name)?.value ?? '';
}
const namesOf = (tags: string): string[] => tags.split(/\s+/u).filter((tag) => tag !== '');
const NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/iu;

/** Large and small letters are the same, and numbers go by how much they are. Only of numbers one is less. */
function holds(op: RuleSign, value: string, other: string): boolean {
  const areNumbers = NUMBER.test(value) && NUMBER.test(other);
  const isSame = areNumbers ? Number(value) === Number(other) : value === other;
  switch (op) {
    case '=': {
      return isSame;
    }
    case '!=': {
      return !isSame;
    }
    case '<': {
      return areNumbers && Number(value) < Number(other);
    }
    case '<=': {
      return areNumbers && Number(value) <= Number(other);
    }
    case '>': {
      return areNumbers && Number(value) > Number(other);
    }
    case '>=': {
      return areNumbers && Number(value) >= Number(other);
    }
    case 'contains': {
      return other !== '' && value.includes(other);
    }
    case 'empty': {
      return value === '';
    }
    case 'notEmpty': {
      return value !== '';
    }
    default: {
      return op satisfies never;
    }
  }
}
const even = (text: string): string => text.trim().toLowerCase();

/** Whether a rule is for a thing. */
export function isFor(rule: Rule, thing: Thing): boolean {
  const { property, tags = '' } = rule;
  if (property === '' || thing.kind === 'layer' || thing.unruled === true) return false;
  const wanted = namesOf(tags);
  if (wanted.length > 0) {
    const own = namesOf(thing.kept?.around?.attrs['tags'] ?? '');
    if (!wanted.some((tag) => own.includes(tag))) return false;
  }
  const value = even(valueIn(thing, property));
  return rule.op === 'scale' ? NUMBER.test(value) : holds(rule.op, value, even(rule.value));
}

const HEX = /^#(?:[\da-f]{3}|[\da-f]{6})$/iu;
const partsOf = (color: string): number[] => {
  const digits = color.length === 4 ? color.slice(1).replaceAll(/./gu, '$&$&') : color.slice(1);
  return [0, 2, 4].map((at) => Number.parseInt(digits.slice(at, at + 2), 16));
};
/** The color at a place from 0 to 1 along some that lie at equal distances. */
export function colorAlong(colors: readonly string[], place: number): string | undefined {
  if (colors.length < 2 || !colors.every((color) => HEX.test(color))) return undefined;
  const at = Math.min(1, Math.max(0, place)) * (colors.length - 1);
  const first = Math.min(colors.length - 2, Math.floor(at));
  const [a, b] = [colors[first], colors[first + 1]].map((color) => partsOf(color ?? '#000000'));
  const mixed = [0, 1, 2].map((i) => {
    const [from, to] = [a?.[i] ?? 0, b?.[i] ?? 0];
    return Math.round(from + (to - from) * (at - first));
  });
  return `#${mixed.map((part) => part.toString(16).padStart(2, '0')).join('')}`;
}

/** What can change, by its name in a style. A value that makes no sense changes nothing. */
type Change = {
  readonly look?: Partial<Look>;
  readonly text?: Partial<TextLook>;
  readonly rotation?: number;
};
const colored =
  (change: (color: string | undefined) => Change, standard?: string) =>
  (value: string): Change | undefined => {
    const color = value === 'inherit' ? undefined : colorOf(value, standard);
    return color === undefined && value !== 'none' ? undefined : change(color);
  };
const numbered =
  (least: number, most: number, change: (number: number) => Change) =>
  (value: string): Change | undefined => {
    const number = numberOf(value, Number.NaN);
    return Number.isNaN(number) ? undefined : change(Math.min(most, Math.max(least, number)));
  };
const switched =
  (change: (on: boolean) => Change) =>
  (value: string): Change | undefined =>
    value === '0' || value === '1' ? change(flag(value)) : undefined;
const CHANGES: ReadonlyMap<string, (value: string) => Change | undefined> = new Map([
  ['fillColor', colored((fill) => ({ look: { fill } }), LOOK.fill)],
  ['gradientColor', colored((gradient) => ({ look: { gradient } }))],
  ['swimlaneFillColor', colored((body) => ({ look: { body } }), LOOK.fill)],
  ['strokeColor', colored((stroke) => ({ look: { stroke } }), LOOK.stroke)],
  ['strokeWidth', numbered(0, 100, (strokeWidth) => ({ look: { strokeWidth } }))],
  ['dashed', switched((on) => ({ look: { dash: on ? [3, 3] : [] } }))],
  ['opacity', numbered(0, 100, (percent) => ({ look: { opacity: percent / 100 } }))],
  ['rounded', switched((rounded) => ({ look: { rounded } }))],
  ['shadow', switched((shadow) => ({ look: { shadow } }))],
  ['fontColor', colored((color) => (color === undefined ? {} : { text: { color } }), LOOK.stroke)],
  ['labelBackgroundColor', colored((back) => ({ text: { back } }), LOOK.fill)],
  ['fontSize', numbered(1, 500, (size) => ({ text: { size } }))],
  [
    'fontStyle',
    numbered(0, 15, (style) => {
      const has = (bit: number): boolean => Math.trunc(style / bit) % 2 === 1;
      return { text: { bold: has(1), italic: has(2), underline: has(4), strike: has(8) } };
    }),
  ],
  ['rotation', numbered(-360, 360, (rotation) => ({ rotation }))],
]);

/** What the rules say of a thing, by the names of a style. The first one that sets a value wins. */
export function styleBy(rules: Rules, thing: Thing): ReadonlyMap<string, string> {
  const found = new Map<string, string>();
  const set = (name: string, value: string): void => {
    if (!found.has(name) && CHANGES.get(name)?.(value) !== undefined) found.set(name, value);
  };
  for (const rule of rules.slice(0, MOST_RULES)) {
    if (!isFor(rule, thing)) continue;
    if (rule.op === 'scale') {
      const { min, max, colors, target } = rule;
      const value = Number(valueIn(thing, rule.property));
      const color = colorAlong(colors, min === max ? 0 : (value - min) / (max - min));
      if (color !== undefined && target.endsWith('Color')) set(target, color);
    } else for (const [name, value] of Object.entries(rule.style)) set(name, value);
  }
  return found;
}

/**
 * Makes a look with some changes. While a thing is dragged it is another one all the time, and its look the same: then
 * the changed one has to be the same too, or everything would be drawn anew.
 */
function changing<T extends object>(): (look: T, key: string, changes: readonly Partial<T>[]) => T {
  const made = new WeakMap<T, Map<string, T>>();
  return (look, key, changes) => {
    if (changes.length === 0) return look;
    const known = made.get(look) ?? new Map<string, T>();
    made.set(look, known);
    const before = known.get(key);
    if (before !== undefined) return before;
    const next = { ...look };
    for (const change of changes) Object.assign(next, change);
    known.set(key, next);
    return next;
  };
}
const lookWith = changing<Look>();
const textLookWith = changing<TextLook>();

/** A shape or a line with the values of a style, by their names in a `.drawio` file. */
export function styled<T extends Shape | Line>(
  thing: T,
  style: readonly (readonly [name: string, value: string])[],
): T {
  const changes = style.flatMap(([name, value]) => CHANGES.get(name)?.(value) ?? []);
  if (changes.length === 0) return thing;
  const key = JSON.stringify(style);
  const looks = changes.flatMap(({ look }): Partial<Look>[] => {
    if (look === undefined) return [];
    // Dashes of its own stay as they are
    return (look.dash?.length ?? 0) > 0 && thing.look.dash.length > 0 ? [] : [look];
  });
  const texts = changes.flatMap(({ text }) => text ?? []);
  const rotation = changes.find((change) => change.rotation !== undefined)?.rotation;
  return {
    ...thing,
    look: lookWith(thing.look, key, looks),
    textLook: textLookWith(thing.textLook, key, texts),
    ...(thing.kind === 'line' || rotation === undefined ? {} : { rotation }),
  };
}
/** A thing as the rules let it look; the same one when they say nothing of it. */
const ruled = (rules: Rules, thing: Thing): Thing =>
  thing.kind === 'layer' ? thing : styled(thing, [...styleBy(rules, thing)]);

type Ruled = {
  readonly things: WeakMap<Thing, Thing>;
  readonly pages: WeakMap<Page['things'], Page['things']>;
};
const known = new WeakMap<Rules, Ruled>();
/** The things of a page as its rules let them look. Without rules they are the things themselves. */
export function ruledThings({ things, rules }: Pick<Page, 'things' | 'rules'>): Page['things'] {
  if (rules === undefined || rules.length === 0) return things;
  const by = known.get(rules) ?? { things: new WeakMap(), pages: new WeakMap() };
  known.set(rules, by);
  const before = by.pages.get(things);
  if (before !== undefined) return before;
  const now = things.map((thing) => {
    const drawn = by.things.get(thing) ?? ruled(rules, thing);
    by.things.set(thing, drawn);
    return drawn;
  });
  by.pages.set(things, now);
  return now;
}
