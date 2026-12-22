/** What every control takes for its own look. It is done in CSS (../src/look.module.css): nothing is read or drawn for it. */
import type { ComponentProps } from '#jsx';

import { cx } from '../src/dom';

import s from '../src/look.module.css';

/** Any CSS color, for both themes or one for each. */
export type TokenColor = string | { light: string; dark: string };

export type Size = 's' | 'm' | 'l';

export type Look = {
  /** `s` for rows and narrow bars, `l` for the main thing on a page and for fingers. */
  size?: Size | undefined;
  /** Another color than the app's accent. The text on it is black or white by itself. With it, `style` has to be an object. */
  accent?: TokenColor | undefined;
};

type Style = ComponentProps<'div'>['style'];

/** A look with a place on the page, for a component that is more than one element. */
export type LookProps = Look & {
  /** For its place on the page, such as the width. */
  className?: string | undefined;
  style?: Style;
};

export const inTheme = (color: TokenColor): string =>
  typeof color === 'string' ? color : `light-dark(${color.light}, ${color.dark})`;

const sizeClass = (size: Size | undefined): string | undefined =>
  size === undefined || size === 'm' ? undefined : cx(s['look'], s[`is-${size}`]);

/** The class and the style of the outer element of a component. */
export function lookOf<Own>(
  base: string | undefined,
  look: Look & { className?: string | undefined; style?: Own },
) {
  const { size, accent, className, style } = look;
  return {
    className: cx(base, sizeClass(size), accent !== undefined && s['has-accent'], className),
    style:
      accent === undefined
        ? style
        : // oxlint-disable-next-line prefer-object-spread -- a spread does not take a generic type
          Object.assign({ '--soroe-accent': inTheme(accent) }, style),
  };
}
