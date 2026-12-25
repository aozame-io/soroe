/** What the charts need from hono/jsx, under React's names (`runtime.react.ts`). */
import type { Child } from 'hono/jsx';
import type { JSX } from 'hono/jsx/jsx-runtime';

export { useId, useRef, useState } from 'hono/jsx';
export { useEffect } from '../../ui/jsx/runtime.honoEffects';
export type ReactElement = JSX.Element;
export type ReactNode = Child;
