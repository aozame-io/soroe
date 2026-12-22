/** What the icons need from Preact, without preact/compat (`runtime.react.ts`). */
import type { ComponentProps, CSSProperties, VNode } from 'preact';
import { jsx } from 'preact/jsx-runtime';

export type SvgProps = ComponentProps<'svg'>;
export type Style = CSSProperties | string;
export type Drawn = VNode;
/** Preact writes the names as they are, and SVG knows only these. */
export const STROKE = { width: 'stroke-width', cap: 'stroke-linecap', join: 'stroke-linejoin' };
export const draw: (tag: 'svg' | 'path', props: Record<string, unknown>) => Drawn = jsx;
