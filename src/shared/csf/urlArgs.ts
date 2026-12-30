/**
 * `args=` / `globals=` in the URL, in Storybook's format (Storybook's router `buildArgsParam` and
 * the preview's `parseArgsParam`):
 *
 *   ?path=/story/button--primary&args=label:Hello+world;size:large;disabled:!true;color:!hex(f00)
 *   &globals=backgrounds.value:dark;backgrounds.grid:!true
 *
 * Nested values use dots (`obj.key:v`) and brackets (`list[0]:v`). Only "safe" values are kept,
 * like Storybook: keys and strings of letters, digits, space, `_` and `-`, numbers, booleans,
 * null / undefined, dates, hex and rgb / hsl colors. Unlike Storybook, strings may be in any language
 * (`TEXT`).
 */
import { isPlainObject } from '../guards';

type Plain = Record<string, unknown>;

const VALIDATION = /^[a-zA-Z0-9 _-]*$/u;
/**
 * Letters, accents and digits of every script, and the punctuation of Chinese and Japanese sentences.
 * Anyone can write a URL, and a story may put its args into HTML, a link or a style. All that ends a
 * text there, or starts something else (`<`, `"`, `:`, `;`, `&`, `/`...), is ASCII, so ASCII stays as
 * narrow as in Storybook and other scripts are harmless. Left out as well: full-width forms of those
 * (`＜` is `<` once a program folds it), invisible characters, and those that turn the text around.
 */
const TEXT = /^[\p{L}\p{M}\p{N} _\-\u3000、。，．・「」『』【】〜～…！？（）]*$/u;
const NUMBER = /^-?[0-9]+(?:\.[0-9]+)?$/u;
/** 1e+21 and 1.5e-7, as JavaScript writes very large and very small numbers. */
const EXPONENT = /^-?[0-9](?:\.[0-9]+)?e[+-][0-9]+$/u;
const HEX = /^#(?:[a-f0-9]{3,4}|[a-f0-9]{6}|[a-f0-9]{8})$/iu;
const COLOR =
  /^(?<space>rgba?|hsla?)\((?<a>[0-9]{1,3}),\s?(?<b>[0-9]{1,3})%?,\s?(?<c>[0-9]{1,3})%?,?\s?(?<alpha>[0-9](?:\.[0-9]{1,2})?)?\)$/iu;

function validate(key: string, value: unknown): boolean {
  if (key === '' || !VALIDATION.test(key)) return false;
  if (value === null || value === undefined || value instanceof Date) return true;
  if (typeof value === 'number' || typeof value === 'boolean') return true;
  if (typeof value === 'string')
    return TEXT.test(value) || NUMBER.test(value) || HEX.test(value) || COLOR.test(value);
  if (Array.isArray(value)) return value.every((v) => validate(key, v));
  if (isPlainObject(value)) return Object.entries(value).every(([k, v]) => validate(k, v));
  return false;
}

const EQUAL = Symbol('deeply equal');

export function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  if (Array.isArray(a) && Array.isArray(b))
    return a.length === b.length && a.every((v, i) => deepEqual(v, b[i]));
  if (isPlainObject(a) && isPlainObject(b)) {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    return [...keys].every((k) => deepEqual(a[k], b[k]));
  }
  return false;
}

/** What changed from `value` to `update` (only the changed leaves of objects and arrays). */
function deepDiff(value: unknown, update: unknown): unknown {
  if (typeof value !== typeof update) return update;
  if (deepEqual(value, update)) return EQUAL;
  if (Array.isArray(value) && Array.isArray(update)) {
    const out: unknown[] = [];
    update.forEach((u, i) => {
      const d = deepDiff(value[i], u);
      if (d !== EQUAL) out[i] = d;
    });
    value.slice(update.length).forEach((_, i) => {
      out[update.length + i] = undefined;
    });
    return out;
  }
  if (isPlainObject(value) && isPlainObject(update)) {
    const out: Plain = {};
    new Set([...Object.keys(value), ...Object.keys(update)]).forEach((key) => {
      const d = deepDiff(value[key], update[key]);
      if (d !== EQUAL) out[key] = d;
    });
    return out;
  }
  return update;
}

function encodeSpecial(value: unknown): unknown {
  if (value === undefined) return '!undefined';
  if (value === null) return '!null';
  if (typeof value === 'boolean') return `!${String(value)}`;
  if (value instanceof Date) return `!date(${value.toISOString()})`;
  if (typeof value === 'string') {
    if (HEX.test(value)) return `!hex(${value.slice(1)})`;
    if (COLOR.test(value)) return `!${value.replaceAll(/[\s%]/gu, '')}`;
    return value;
  }
  if (Array.isArray(value)) return value.map((v: unknown) => encodeSpecial(v));
  if (isPlainObject(value))
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, encodeSpecial(v)]));
  return value;
}

/** Text that every version can read from a URL: up to 0.1.0-alpha.9, and in Storybook, only ASCII came through. */
const oldText = (value: unknown): boolean => {
  if (typeof value === 'string') return /^[ -~]*$/u.test(value);
  if (Array.isArray(value)) return value.every((v) => oldText(v));
  return !isPlainObject(value) || Object.values(value).every((v) => oldText(v));
};

/**
 * The changed args that `args=` leaves out, or that a catalog which only reads ASCII there
 * (`ascii`) drops: it shows its own values for them.
 */
export function argsLostInUrl(changed: Plain, ascii: boolean): string[] {
  return Object.entries(changed)
    .filter(([key, value]) => !validate(key, value) || (ascii && !oldText(value)))
    .map(([key]) => key);
}

/** URI-encodes, then puts back the characters Storybook leaves readable. */
function encode(s: string): string {
  return encodeURIComponent(s)
    .replaceAll('%20', '+')
    .replaceAll('%5B', '[')
    .replaceAll('%5D', ']')
    .replaceAll('%2C', ',')
    .replaceAll('%3A', ':');
}

function flatten(prefix: string, value: unknown, out: string[]): void {
  if (Array.isArray(value)) {
    // Sparse on purpose: only the changed indexes are written.
    value.forEach((v: unknown, i) => {
      flatten(`${prefix}[${String(i)}]`, v, out);
    });
    return;
  }
  if (isPlainObject(value)) {
    Object.entries(value).forEach(([k, v]) => {
      flatten(`${prefix}.${k}`, v, out);
    });
    return;
  }
  out.push(`${encode(prefix)}:${encode(String(value))}`);
}

/** The `args=` value for the args that differ from `initial` (`''` when none do). */
export function buildArgsParam(initial: Plain | undefined, args: Plain): string {
  const update = deepDiff(initial ?? {}, args);
  if (!isPlainObject(update)) return '';
  const safe = Object.entries(update).filter(([k, v]) => validate(k, v));
  const parts: string[] = [];
  safe.forEach(([key, value]) => {
    flatten(key, encodeSpecial(value), parts);
  });
  return parts.join(';');
}

function decodeValue(raw: string): unknown {
  if (raw.startsWith('!')) {
    if (raw === '!undefined') return undefined;
    if (raw === '!null') return null;
    if (raw === '!true') return true;
    if (raw === '!false') return false;
    if (raw.startsWith('!date(') && raw.endsWith(')'))
      return new Date(raw.replaceAll(' ', '+').slice(6, -1));
    if (raw.startsWith('!hex(') && raw.endsWith(')')) return `#${raw.slice(5, -1)}`;
    const color = COLOR.exec(raw.slice(1))?.groups;
    if (color !== undefined) {
      const { space = '', a = '', b = '', c = '', alpha } = color;
      const unit = space.toLowerCase().startsWith('hsl') ? '%' : '';
      const channels = `${a}, ${b}${unit}, ${c}${unit}`;
      return alpha === undefined ? `${space}(${channels})` : `${space}(${channels}, ${alpha})`;
    }
  }
  if (NUMBER.test(raw)) {
    const n = Number(raw);
    return String(n) === raw ? n : raw;
  }
  return raw;
}

function decode(s: string): string {
  const spaced = s.replaceAll('+', ' ');
  try {
    return decodeURIComponent(spaced);
  } catch {
    return spaced;
  }
}

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const PATH_PART = /[^.[\]]+|\[\d*\]/gu;

/** Sets `obj.a[0].b` style paths; `[]` appends. Ignores prototype-polluting keys. */
function setPath(target: Plain, path: string, value: unknown): void {
  const parts = path.match(PATH_PART) ?? [];
  if (parts.some((p) => UNSAFE_KEYS.has(p))) return;
  let node: Plain | unknown[] = target;
  parts.forEach((part, i) => {
    const last = i === parts.length - 1;
    const next = parts[i + 1];
    const isIndex = part.startsWith('[');
    const key = isIndex ? part.slice(1, -1) : part;
    const container: Plain | unknown[] = node;
    const index = Array.isArray(container) ? (key === '' ? container.length : Number(key)) : key;
    const existing: unknown = Array.isArray(container)
      ? container[Number(index)]
      : container[String(index)];
    const child: unknown = last ? value : (existing ?? (next?.startsWith('[') === true ? [] : {}));
    if (Array.isArray(container)) container[Number(index)] = child;
    else container[String(index)] = child;
    if (!last && (Array.isArray(child) || isPlainObject(child))) node = child;
  });
}

/** Parses an `args=` / `globals=` value. Unsafe entries are dropped, as in Storybook. */
export function parseArgsParam(param: string | null | undefined): Plain {
  if (param === null || param === undefined || param === '') return {};
  const out: Plain = {};
  param.split(';').forEach((part) => {
    const colon = part.indexOf(':');
    if (colon <= 0) return;
    const raw = part.slice(colon + 1);
    // Looked at before the `+` of 1e+21 is read as a space
    const value = EXPONENT.test(raw) ? Number(raw) : decodeValue(decode(raw));
    setPath(out, decode(part.slice(0, colon)), value);
  });
  return Object.fromEntries(Object.entries(out).filter(([k, v]) => validate(k, v)));
}

/**
 * Applies URL args on top of the story's args like Storybook's `combineArgs`: objects merge key
 * by key, arrays index by index, and `undefined` (`!undefined`) removes a key.
 */
function combineArgs(value: unknown, update: unknown): unknown {
  if (Array.isArray(value) && Array.isArray(update)) {
    const merged: unknown[] = value.map((v: unknown) => v);
    update.forEach((u: unknown, i) => {
      merged[i] = combineArgs(value[i], u);
    });
    return merged.filter((v) => v !== undefined);
  }
  if (!isPlainObject(value) || !isPlainObject(update)) return update;
  const out: Plain = {};
  new Set([...Object.keys(value), ...Object.keys(update)]).forEach((key) => {
    const next = key in update ? combineArgs(value[key], update[key]) : value[key];
    if (next !== undefined) out[key] = next;
  });
  return out;
}

/**
 * What the user changed: laid over `initial` with {@link mergeArgs}, it gives `args` again. Removed
 * keys and list items are in it as `undefined`.
 */
export function argsDelta(initial: Plain, args: Plain): Plain {
  const delta = deepDiff(initial, args);
  return isPlainObject(delta) ? delta : {};
}

/** The URL's globals in full: a link holds only the changed keys, the others come from `initial`. */
export function urlGlobalsOver(initial: Plain, urlGlobals: Plain): Plain {
  return Object.fromEntries(
    Object.entries(urlGlobals).map(([key, value]) => [key, combineArgs(initial[key], value)]),
  );
}

/** {@link combineArgs} for two arg objects. */
export function mergeArgs(initial: Plain, overrides: Plain): Plain {
  const merged = combineArgs(initial, overrides);
  return isPlainObject(merged) ? merged : { ...initial, ...overrides };
}
