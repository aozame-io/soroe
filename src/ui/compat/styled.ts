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

import {
  asInterpolation,
  fromArgs,
  serialize,
  type Interpolation,
  type Props,
  type SerializedStyles,
  type Theme,
} from './cssText';

export type { Interpolation, SerializedStyles, Theme } from './cssText';

const ThemeContext = createContext<Theme | undefined>(undefined);
let defaultTheme = (): Theme => ({});

/** The theme where no `ThemeProvider` is around, such as an addon's block on a docs page. */
export function setDefaultTheme(theme: () => Theme): void {
  defaultTheme = theme;
}

let sheet: HTMLStyleElement | undefined;
const inserted = new Set<string>();

function insert(rule: string): void {
  if (inserted.has(rule)) return;
  inserted.add(rule);
  if (sheet === undefined) {
    sheet = document.createElement('style');
    sheet.dataset['soroeStyled'] = '';
    document.head.append(sheet);
  }
  sheet.append(rule);
}

function hash(text: string): string {
  let h = 5381;
  // oxlint-disable-next-line no-restricted-syntax -- speed: hashes the whole text of each style, on every new one
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h, 33) ^ (text.codePointAt(i) ?? 0);
  return (h >>> 0).toString(36);
}

/** CSS text of every class made here, by name. */
const cssOf = new Map<string, string>();

/** Class name for the CSS text (inserted once). */
function classFor(cssText: string): string {
  const name = `wcs-${hash(cssText)}`;
  cssOf.set(name, cssText);
  insert(`.${name}{${cssText}}`);
  return name;
}

/**
 * The `className` of an element with its own styles and one given by its parent. As in emotion,
 * classes made here are merged into one with the parent's styles last, so those win.
 */
function classNames(own: string, given: unknown): string | undefined {
  const names = typeof given === 'string' ? given.split(/\s+/u).filter((n) => n !== '') : [];
  const text = [own, ...names.map((n) => cssOf.get(n) ?? '')].filter((t) => t !== '').join(';');
  const out = [
    ...(text === '' ? [] : [classFor(text)]),
    ...names.filter((n) => cssOf.get(n) === undefined),
  ];
  return out.length === 0 ? undefined : out.join(' ');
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

/**
 * emotion's `jsx`: `createElement` with a `css` prop (a style object, `css`…`` styles, a list of
 * them, or a function of the theme). The styles arrive as a class.
 */
export function jsx(type: unknown, props: Props | null, ...children: ReactNode[]): ReactNode {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- タグ名かコンポーネント。React がどちらも受ける
  const tag = type as string;
  if (props === null || !Object.hasOwn(props, 'css')) return createElement(tag, props, ...children);
  const key = typeof props['key'] === 'string' ? props['key'] : undefined;
  return createElement(WithCss, { key, type: tag, given: props, content: children });
}

function WithCss(p: { type: string; given: Props; content: ReactNode[] }): ReactNode {
  const theme = useTheme();
  const { css: styles, className, key: _key, ...rest } = p.given;
  const value = asInterpolation(styles);
  // As in emotion, a `css` function gets the theme itself, not the props.
  const text = serialize(typeof value === 'function' ? value(theme) : value, {});
  return createElement(p.type, { ...rest, className: classNames(text, className) }, ...p.content);
}

/** Global styles: `<Global styles={css`body { … }`} />`. */
export function Global({ styles }: { styles: Interpolation }): null {
  const theme = useTheme();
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
      const theme = useTheme();
      const as = props['as'] ?? tag;
      const own: Props = {};
      Object.entries(props).forEach(([k, v]) => {
        if (k === 'as' || k === 'theme' || k.startsWith('$')) return;
        if (typeof as !== 'string' || k === 'ref' || forwardable(k)) own[k] = v;
      });
      own['className'] = classNames(fromArgs(styles, { ...props, theme }), props['className']);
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
  const outer = useContext(ThemeContext) ?? {};
  const value = typeof theme === 'function' ? theme(outer) : { ...outer, ...theme };
  return createElement(ThemeContext.Provider, { value }, children);
}

export function useTheme(): Theme {
  return useContext(ThemeContext) ?? defaultTheme();
}

export function withTheme<P extends Props>(Component: ComponentType<P>): ComponentType<P> {
  return function WithTheme(props: P) {
    return createElement(Component, { ...props, theme: useTheme() });
  };
}
