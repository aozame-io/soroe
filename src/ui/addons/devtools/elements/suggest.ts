/** What can be written in a field of the Styles list. The browser says which properties and words it knows. */
import { isValid } from './declarations';

const WORDS = [
  'auto',
  'none',
  'normal',
  'inherit',
  'initial',
  'unset',
  '0',
  '1',
  '100%',
  'fit-content',
  'min-content',
  'max-content',
  'transparent',
  'currentcolor',
  'black',
  'white',
  'block',
  'inline',
  'inline-block',
  'flex',
  'inline-flex',
  'grid',
  'inline-grid',
  'contents',
  'static',
  'relative',
  'absolute',
  'fixed',
  'sticky',
  'visible',
  'hidden',
  'clip',
  'scroll',
  'row',
  'column',
  'row-reverse',
  'column-reverse',
  'wrap',
  'nowrap',
  'balance',
  'pretty',
  'start',
  'end',
  'center',
  'stretch',
  'baseline',
  'flex-start',
  'flex-end',
  'left',
  'right',
  'space-between',
  'space-around',
  'space-evenly',
  'top',
  'bottom',
  'middle',
  'justify',
  'solid',
  'dashed',
  'dotted',
  'double',
  'bold',
  '400',
  '600',
  '700',
  'italic',
  'underline',
  'line-through',
  'uppercase',
  'lowercase',
  'capitalize',
  'pointer',
  'default',
  'not-allowed',
  'cover',
  'contain',
  'fill',
  'border-box',
  'content-box',
  'break-word',
  'anywhere',
  'pre-wrap',
  'break-all',
  'ellipsis',
  'isolate',
  'multiply',
  'ease',
  'linear',
  'sans-serif',
  'monospace',
];

let names: string[] | undefined;

/** `backgroundColor` → `background-color` */
const written = (key: string): string => key.replaceAll(/[A-Z]/gu, (c) => `-${c.toLowerCase()}`);

export function propertyNames(): string[] {
  const { style } = document.createElement('i');
  // Some browsers have them on the object, others on its prototype
  const keys = [...Object.keys(style), ...Object.getOwnPropertyNames(Object.getPrototypeOf(style))];
  names ??= [
    ...new Set(
      keys.filter((key) => /^[a-z]+$/iu.test(key) && !/^(?:webkit|moz)/iu.test(key)).map(written),
    ),
  ]
    .filter((name) => CSS.supports(name, 'inherit'))
    .toSorted();
  return names;
}

const words = new Map<string, string[]>();

/** Words of the property, then the project's variables. */
export function valuesFor(prop: string, variables: readonly string[]): string[] {
  const known = prop.startsWith('--')
    ? []
    : (words.get(prop) ?? WORDS.filter((word) => isValid(prop, word)));
  words.set(prop, known);
  return [...known, ...variables.filter((name) => name !== prop).map((name) => `var(${name})`)];
}

/** `value` with the number at `at` one step up or down, and where it stands; nothing without a number there. */
export function stepNumber(
  value: string,
  at: number,
  step: number,
): { value: string; start: number; end: number } | undefined {
  const found = [...value.matchAll(/(?<![\w#-])-?(?:\d+\.?\d*|\.\d+)/gu)].find(
    (match) => match.index <= at && at <= match.index + match[0].length,
  );
  if (found === undefined) return undefined;
  const next = String(Math.round((Number(found[0]) + step) * 1000) / 1000);
  const end = found.index + found[0].length;
  return {
    value: `${value.slice(0, found.index)}${next}${value.slice(end)}`,
    start: found.index,
    end: found.index + next.length,
  };
}
