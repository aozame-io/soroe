/** What the icons need from React. The other two files have the same for Preact and hono/jsx. */
import type { ComponentProps, CSSProperties, ReactElement } from 'react';
import { jsx } from 'react/jsx-runtime';

export type SvgProps = ComponentProps<'svg'>;
export type Style = CSSProperties;
export type Drawn = ReactElement;
/** React warns about `stroke-width`. */
export const STROKE = { width: 'strokeWidth', cap: 'strokeLinecap', join: 'strokeLinejoin' };
export const draw: (tag: 'svg' | 'path', props: Record<string, unknown>) => Drawn = jsx;
