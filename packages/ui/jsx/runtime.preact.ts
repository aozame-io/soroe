/**
 * What the components need from the framework, for Preact, under React's names (`runtime.react.ts`).
 * Without preact/compat. Soroe's own UI takes its own copy of Preact (`runtime.soroe.ts`).
 */
import type { ComponentChildren, JSX } from 'preact';

export { createContext } from 'preact';
export {
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'preact/hooks';
// The JSX runtime too (`#jsx/jsx-runtime`), so that where Preact comes from is said only here
export { Fragment, jsx, jsxDEV, jsxs, type JSX } from 'preact/jsx-runtime';
export type ReactNode = ComponentChildren;
export type ReactElement = JSX.Element;
/** `Omit` for each member of a union: Preact types `<input>` by its `type`. */
type OmitEach<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
/** `className` is a plain string here; Preact also takes a signal, which `cx` could not join. */
export type ComponentProps<T extends keyof JSX.IntrinsicElements> = OmitEach<
  JSX.IntrinsicElements[T],
  'className'
> & { className?: string | undefined };
/** Whether the `value` of a `<select>` reaches the HTML a server writes, as the chosen `<option>`. */
export const WRITES_SELECT_VALUE = true as boolean;
