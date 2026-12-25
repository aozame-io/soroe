/** What the components need from the framework, for hono/jsx, under React's names (`runtime.react.ts`). */
import type { Child } from 'hono/jsx';
import type { JSX } from 'hono/jsx/jsx-runtime';

export {
  createContext,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'hono/jsx';
export { useEffect } from './runtime.honoEffects';
export type ReactNode = Child;
export type ReactElement = JSX.Element;
export type ComponentProps<T extends keyof JSX.IntrinsicElements> = JSX.IntrinsicElements[T];
/** Whether the `value` of a `<select>` reaches the HTML a server writes, as the chosen `<option>`. */
export const WRITES_SELECT_VALUE = false as boolean;
