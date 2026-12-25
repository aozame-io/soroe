/** The texts in the props of an element, in the language of the toolbar (./language.ts). */
import { isTranslating, translated } from './language';

/** Props that hold text for people. Any other may be compared with something. */
const TEXTS =
  /^(?:children|label|title|placeholder|text|name|nameLabel|hint|note|description|error|message|draft|detail|question|group|header|empty|unit|aria-label|alt)$/u;
/** Lists of things with such texts in them. */
const LISTS =
  /^(?:children|items|options|columns|rows|groups|commands|steps|series|marks|presets|colors|files|pins|initial|tips|events|kinds|periods)$/u;
/** One thing with such texts in it. In other parts the same prop is a plain value, which stays. */
const THINGS = /^(?:x|y|highlight)$/u;
/** More is a list to scroll through, such as the 10,000 lines of `VirtualList`. */
const MOST = 200;

function inWords(value: unknown): unknown {
  if (typeof value === 'string') return translated(value);
  if (Array.isArray(value)) return value.length > MOST ? value : value.map((v) => inWords(v));
  // An element has been through here by itself
  return isPlain(value) ? propsInWords(value) : value;
}

const isPlain = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && value.constructor === Object;

function propsInWords(props: Record<string, unknown>, host = false): Record<string, unknown> {
  const next: Record<string, unknown> = { ...props };
  Object.entries(props).forEach(([name, value]) => {
    if (
      (typeof value === 'string' && TEXTS.test(name)) ||
      LISTS.test(name) ||
      (isPlain(value) && THINGS.test(name))
    )
      next[name] = inWords(value);
    // An `<option>` without a value has its text as the value
    else if (host && name === 'value') next[name] = inWords(value);
  });
  return next;
}

/** The props of an element of this type as they are drawn. */
export function elementInWords(type: unknown, props: object): object {
  if (!isTranslating() || (typeof type !== 'string' && typeof type !== 'function')) return props;
  return propsInWords({ ...props }, type === 'select' || type === 'option');
}
