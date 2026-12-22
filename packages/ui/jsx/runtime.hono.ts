/** What the components need from the framework, for hono/jsx, under React's names (`runtime.react.ts`). */
import type { Child, JSX } from 'hono/jsx';

export { useEffect, useId, useRef, useState } from 'hono/jsx';
export type ReactNode = Child;
export type ComponentProps<T extends keyof JSX.IntrinsicElements> = JSX.IntrinsicElements[T];
