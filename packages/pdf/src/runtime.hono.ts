/** What the viewer needs from hono/jsx, under React's names (`runtime.react.ts`). */
import type { Child } from 'hono/jsx';
import type { JSX } from 'hono/jsx/jsx-runtime';

export { useEffect, useMemo, useRef, useState } from 'hono/jsx';
export type ReactNode = Child;
export type ReactElement = JSX.Element;
