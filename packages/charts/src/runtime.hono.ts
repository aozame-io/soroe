/** What the charts need from hono/jsx, under React's names (`runtime.react.ts`). */
import type { JSX } from 'hono/jsx/jsx-runtime';

export { useEffect, useRef } from 'hono/jsx';
export type ReactElement = JSX.Element;
