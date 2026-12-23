/**
 * What the icons need, for Soroe's own screens: the Preact that Soroe carries with it, so that a page
 * never has two (`packages/ui/jsx/runtime.soroe.ts`). This is the default of `#icon-runtime`.
 */
import { jsx, jsxs } from '../../../vendor/preact';
import type { Drawn } from './runtime.preact';

export type { Drawn, Style, SvgProps } from './runtime.preact';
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
