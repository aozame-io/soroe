/** What the icons need from hono/jsx (`runtime.react.ts`). */
import type { JSX } from 'hono/jsx';
import { jsx, jsxs } from 'hono/jsx/jsx-runtime';

type Any = JSX.HTMLAttributes;
/** hono has no type for `<svg>`, and its attributes allow any name: here only those it knows. */
export type SvgProps = {
  [K in keyof Any as string extends K ? never : K]?: Any[K];
} & {
  className?: string | undefined;
  fill?: string;
  stroke?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
};
export type Style = JSX.CSSProperties | string;
export type Drawn = ReturnType<typeof jsx>;
export const STROKE = {
  width: 'stroke-width',
  cap: 'stroke-linecap',
  join: 'stroke-linejoin',
  tone: 'fill-opacity',
  rule: 'fill-rule',
};
export const draw: (tag: 'svg' | 'path', props: Record<string, unknown>) => Drawn = jsx;
/** With more than one child: React asks for keys otherwise. */
export const drawAll: typeof draw = jsxs;
