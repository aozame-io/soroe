/** CSS text from what emotion's functions accept: templates, style objects, functions and lists. */
import { isRecord } from '../../shared/guards';

export type Theme = Record<string, unknown>;
/** What `css` returns; interpolate it into other styles. */
export type SerializedStyles = { styles: string; toString: () => string };

export type Props = Record<string, unknown>;
export type Interpolation =
  | string
  | number
  | boolean
  | null
  | undefined
  | SerializedStyles
  | ((props: Props) => Interpolation)
  | readonly Interpolation[]
  | { readonly [key: string]: Interpolation };

const UNITLESS = new Set([
  'flex',
  'flexGrow',
  'flexShrink',
  'fontWeight',
  'lineHeight',
  'opacity',
  'order',
  'zIndex',
  'zoom',
  'gridRow',
  'gridColumn',
]);

const kebab = (key: string): string =>
  key.startsWith('--') ? key : key.replaceAll(/[A-Z]/gu, (c) => `-${c.toLowerCase()}`);

function isSerialized(v: unknown): v is SerializedStyles {
  return isRecord(v) && typeof v['styles'] === 'string';
}

function declaration(key: string, value: Interpolation, props: Props): string {
  if (isRecord(value) && !isSerialized(value)) {
    const selector = key.includes('&') || key.startsWith('@') ? key : `& ${key}`;
    return `${selector}{${serialize(value, props)}}`;
  }
  const resolved = typeof value === 'function' ? value(props) : value;
  if (resolved === null || resolved === undefined || typeof resolved === 'boolean') return '';
  if (typeof resolved === 'number') {
    const unit = resolved !== 0 && !UNITLESS.has(key) ? 'px' : '';
    return `${kebab(key)}:${String(resolved)}${unit};`;
  }
  if (typeof resolved === 'string') return `${kebab(key)}:${resolved};`;
  // An array of values: fallbacks, one declaration each (as emotion does).
  if (Array.isArray(resolved))
    return resolved.map((v: Interpolation) => declaration(key, v, props)).join('');
  // A function returned styles: nest them under the key like an object.
  return isSerialized(resolved) ? '' : declaration(key, resolved, props);
}

/** Turns any interpolation into CSS text (declarations and nested rules). */
export function serialize(value: Interpolation, props: Props): string {
  if (value === null || value === undefined || typeof value === 'boolean') return '';
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (typeof value === 'function') return serialize(value(props), props);
  if (Array.isArray(value)) return value.map((v: Interpolation) => serialize(v, props)).join('');
  if (isSerialized(value)) return value.styles;
  return Object.entries(value)
    .map(([k, v]) => declaration(k, v, props))
    .join('');
}

/** Tagged template or style objects / functions, like emotion's arguments. */
export function fromArgs(args: readonly unknown[], props: Props): string {
  const [first, ...rest] = args;
  if (Array.isArray(first) && 'raw' in first) {
    const strings: readonly string[] = first;
    return strings
      .map((s, i) => {
        const v = rest[i];
        return i < rest.length ? `${s}${serialize(asInterpolation(v), props)}` : s;
      })
      .join('');
  }
  return args.map((a) => serialize(asInterpolation(a), props)).join('');
}

export function asInterpolation(v: unknown): Interpolation {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- アドオンが渡す値は emotion と同じ形（文字列・数・関数・オブジェクト・配列）の約束
  return v as Interpolation;
}
