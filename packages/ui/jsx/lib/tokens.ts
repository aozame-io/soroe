/** The app's own look: what `UiProvider` gets as `tokens`, as the CSS variables of the design system. */

import { inTheme, type TokenColor } from '../look';

type ColorName =
  | 'bg'
  | 'surface'
  | 'surfaceHover'
  | 'border'
  | 'inputBorder'
  | 'text'
  | 'textMuted'
  | 'accent'
  | 'accentText'
  | 'accentSoft'
  | 'onAccent'
  | 'danger'
  | 'dangerSoft'
  | 'onDanger'
  | 'success'
  | 'successSoft'
  | 'warning'
  | 'warningSoft';

export type Tokens = Partial<Record<ColorName, TokenColor>> & {
  /** The corners of buttons and fields in px. Boxes around them get one and a half of it. */
  radius?: number;
  font?: string;
  /** For code and values. */
  fontMono?: string;
  /** The line width of the icons of `@soroe/icons`, on their grid of 16. */
  iconStroke?: number;
  /**
   * `solid` fills the icons, `duotone` fills them lightly behind their lines, `line` is the default.
   * For the icons of `@soroe/icons` and those inside the components.
   */
  iconStyle?: 'line' | 'solid' | 'duotone';
  /** How strongly the icons are filled, from 0 to 1, for another strength than `duotone` has (0.2). */
  iconTone?: number;
  /** `sharp` gives the icons square ends and pointed corners. */
  iconCorners?: 'round' | 'sharp';
  /** The height of buttons and fields in px, else 28. Those with another `size` go by it. */
  controlHeight?: number;
  /** The size of the text in px, else 14. */
  fontSize?: number;
};

/** The variables by name: `--soroe-accent`. */
export type TokenStyle = Readonly<Record<string, string>>;

/**
 * Black or white, whichever has more contrast on the color. Both have the same where the luminance is
 * 0.179, so one of them always has 4.5:1 (WCAG 1.4.3).
 */
const LIGHT_OR_DARK = 'clamp(0, (0.179 - (0.2126 * r + 0.7152 * g + 0.0722 * b)) * 1e6, 1)';
const on = (name: string): string =>
  `color(from var(--soroe-${name}) srgb-linear ${LIGHT_OR_DARK} ${LIGHT_OR_DARK} ${LIGHT_OR_DARK})`;

/** The accent as a text, dark or light enough for 4.5:1 on every surface. The same as in look.module.css. */
const ACCENT_TEXT = 'oklch(from var(--soroe-accent) var(--soroe-accent-lightness) c h)';

/** The accent of what has only its color, such as a slider: 3:1 on every surface. As in look.module.css. */
const ACCENT_MARK = 'oklch(from var(--soroe-accent) var(--soroe-accent-mark-lightness) c h)';

const px = (length: number): string => `${String(length)}px`;

const softOf = (name: string): string =>
  `color-mix(in srgb, var(--soroe-${name}) 12%, transparent)`;

const variable = (name: string): string =>
  `--soroe-${name.replaceAll(/[A-Z]/gu, (letter) => `-${letter.toLowerCase()}`)}`;

/** What belongs to a color comes with it, unless the app gives it too. */
export function tokenStyle(tokens: Tokens): TokenStyle {
  const { radius, controlHeight, fontSize, iconCorners, iconStyle, ...given } = tokens;
  const style: Record<string, string> = {};
  (['accent', 'danger', 'success', 'warning'] as const).forEach((name) => {
    if (given[name] !== undefined) style[`--soroe-${name}-soft`] = softOf(name);
  });
  (['accent', 'danger'] as const).forEach((name) => {
    if (given[name] !== undefined) style[`--soroe-on-${name}`] = on(name);
  });
  if (given.accent !== undefined) {
    style['--soroe-accent-text'] = ACCENT_TEXT;
    style['--soroe-accent-mark'] = ACCENT_MARK;
    style['--soroe-on-accent-mark'] = on('accent-mark');
    style['--soroe-switch-knob'] = 'var(--soroe-surface)';
  }
  Object.entries(given).forEach(([name, value]) => {
    style[variable(name)] = typeof value === 'number' ? String(value) : inTheme(value);
  });
  if (iconStyle !== undefined) {
    style['--soroe-icon-solid'] = iconStyle === 'solid' ? '1' : '0';
    // A strength of its own (`iconTone`) is already there
    style['--soroe-icon-tone'] ??= iconStyle === 'duotone' ? '0.2' : '0';
  }
  if (iconCorners !== undefined) {
    style['--soroe-icon-cap'] = iconCorners === 'sharp' ? 'square' : 'round';
    style['--soroe-icon-join'] = iconCorners === 'sharp' ? 'miter' : 'round';
  }
  if (radius !== undefined) {
    style['--soroe-radius-s'] = px(radius);
    style['--soroe-radius-input'] = px(radius);
    style['--soroe-radius-m'] = px(radius * 1.5);
  }
  if (controlHeight !== undefined) {
    // Not under 24px, to be hit (WCAG 2.5.8)
    style['--soroe-control-s'] = px(Math.max(24, controlHeight - 4));
    style['--soroe-control-m'] = px(controlHeight);
    style['--soroe-control-l'] = px(controlHeight + 4);
    style['--soroe-control-xl'] = px(controlHeight + 12);
  }
  if (fontSize !== undefined) {
    style['--soroe-text-s'] = px(Math.max(12, fontSize - 2));
    style['--soroe-text-m'] = px(fontSize);
    style['--soroe-text-l'] = px(fontSize + 2);
  }
  return style;
}
