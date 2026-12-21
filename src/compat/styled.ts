/**
 * A small stand-in for emotion's `styled` / `css` / `keyframes` / `Global` (what Storybook's
 * `storybook/theming` re-exports), so React addons can style themselves without emotion.
 *
 * Styles become one class each (`.wcs-<hash>`), inserted into a single `<style>`; nested selectors
 * (`'&:hover'`, `'& > svg'`) use native CSS nesting.
 */
import {
  createContext,
  createElement,
  useContext,
  useInsertionEffect,
  type ComponentType,
  type ReactNode,
} from 'react';

import { isRecord } from '../guards';

export type Theme = Record<string, unknown>;
export const ThemeContext = createContext<Theme>({});

/** What `css` returns; interpolate it into other styles. */
export type SerializedStyles = { styles: string; toString: () => string };

type Props = Record<string, unknown>;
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
function fromArgs(args: readonly unknown[], props: Props): string {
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

function asInterpolation(v: unknown): Interpolation {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- アドオンが渡す値は emotion と同じ形（文字列・数・関数・オブジェクト・配列）の約束
  return v as Interpolation;
}

let sheet: HTMLStyleElement | undefined;
const inserted = new Set<string>();

function insert(rule: string): void {
  if (inserted.has(rule)) return;
  inserted.add(rule);
  if (sheet === undefined) {
    sheet = document.createElement('style');
    sheet.dataset['wcStyled'] = '';
    document.head.append(sheet);
  }
  sheet.append(rule);
}

function hash(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h, 33) ^ (text.codePointAt(i) ?? 0);
  return (h >>> 0).toString(36);
}

/** Class name for the CSS text (inserted once). */
export function classFor(cssText: string): string {
  const name = `wcs-${hash(cssText)}`;
  insert(`.${name}{${cssText}}`);
  return name;
}

export function css(...args: unknown[]): SerializedStyles {
  const styles = fromArgs(args, {});
  return { styles, toString: () => styles };
}

export function keyframes(...args: unknown[]): string {
  const body = fromArgs(args, {});
  const name = `wck-${hash(body)}`;
  insert(`@keyframes ${name}{${body}}`);
  return name;
}

/** Global styles: `<Global styles={css`body { … }`} />`. */
export function Global({ styles }: { styles: Interpolation }): null {
  const theme = useContext(ThemeContext);
  const text = serialize(styles, { theme });
  useInsertionEffect(() => {
    const el = document.createElement('style');
    el.textContent = text;
    document.head.append(el);
    return () => {
      el.remove();
    };
  }, [text]);
  return null;
}

const DOM_PROPS = new Set([
  'children',
  'className',
  'style',
  'id',
  'title',
  'role',
  'href',
  'target',
  'rel',
  'type',
  'value',
  'defaultValue',
  'disabled',
  'checked',
  'defaultChecked',
  'name',
  'placeholder',
  'tabIndex',
  'src',
  'alt',
  'width',
  'height',
  'htmlFor',
  'rows',
  'cols',
  'min',
  'max',
  'step',
  'readOnly',
  'autoFocus',
  'selected',
  'multiple',
  'download',
  'hidden',
  'open',
  'viewBox',
  'd',
  'fill',
  'stroke',
  'xmlns',
  'dangerouslySetInnerHTML',
]);

function forwardable(key: string): boolean {
  return DOM_PROPS.has(key) || /^(?:on[A-Z]|aria-|data-)/u.test(key);
}

type Styled = (...styles: unknown[]) => ComponentType<Props>;

function createStyled(tag: unknown): Styled {
  return (...styles) => {
    // React 19 passes `ref` as a prop, so it is forwarded with the others.
    function Component(props: Props): ReactNode {
      const theme = useContext(ThemeContext);
      const as = props['as'] ?? tag;
      const cls = classFor(fromArgs(styles, { ...props, theme }));
      const own: Props = {};
      for (const [k, v] of Object.entries(props)) {
        if (k === 'as' || k === 'theme' || k.startsWith('$')) continue;
        if (typeof as !== 'string' || k === 'ref' || forwardable(k)) own[k] = v;
      }
      const extra = typeof props['className'] === 'string' ? ` ${props['className']}` : '';
      own['className'] = `${cls}${extra}`;
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- タグ名かコンポーネント（styled(Button) など）。React がどちらも受ける
      return createElement(as as string, own);
    }
    Component.displayName = `Styled(${typeof tag === 'string' ? tag : 'Component'})`;
    return Component;
  };
}

/** `styled.div`…`` / `styled('div')(…)` / `styled(Component)(…)`. */
// prettier-ignore
const TAGS = [
  'a', 'button', 'code', 'details', 'div', 'em', 'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'header', 'hr', 'img', 'input', 'label', 'li', 'nav', 'ol', 'option', 'p', 'pre', 'section', 'select', 'small', 'span', 'strong', 'summary', 'svg', 'table', 'tbody', 'td', 'textarea', 'th', 'thead', 'tr', 'ul',
] as const;
type Tag = (typeof TAGS)[number];

// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- TAGS の全部の名前で作るので、どのタグも揃っている
const byTag = Object.fromEntries(TAGS.map((tag) => [tag, createStyled(tag)])) as Record<
  Tag,
  Styled
>;

export const styled: ((tag: unknown) => Styled) & Record<Tag, Styled> = Object.assign(
  createStyled,
  byTag,
);

export function ThemeProvider({
  theme,
  children,
}: {
  theme: Theme | ((outer: Theme) => Theme);
  children?: ReactNode;
}): ReactNode {
  const outer = useContext(ThemeContext);
  const value = typeof theme === 'function' ? theme(outer) : { ...outer, ...theme };
  return createElement(ThemeContext.Provider, { value }, children);
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

export function withTheme<P extends Props>(Component: ComponentType<P>): ComponentType<P> {
  return function WithTheme(props: P) {
    return createElement(Component, { ...props, theme: useTheme() });
  };
}
