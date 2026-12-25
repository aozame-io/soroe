/** What the maps need from hono/jsx, under React's names (`runtime.react.ts`). */
import type { JSX } from 'hono/jsx/jsx-runtime';

export { useId, useMemo, useRef, useState } from 'hono/jsx';
export { useEffect } from '../../ui/jsx/runtime.honoEffects';
export type ReactElement = JSX.Element;
