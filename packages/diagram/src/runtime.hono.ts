/** What the editor needs from hono/jsx, under React's names (`runtime.react.ts`). */
import type { Child } from 'hono/jsx';
import type { JSX } from 'hono/jsx/jsx-runtime';

export { useId, useLayoutEffect, useRef, useState } from 'hono/jsx';
export { useEffect } from '../../ui/jsx/runtime.honoEffects';
export type ReactNode = Child;
export type ReactElement = JSX.Element;
