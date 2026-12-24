/**
 * What the components need from the framework, for Soroe's own UI: the Preact it carries with it
 * (scripts/vendor/preact.ts), so that a page never has two. This is the default of `#jsx`.
 */
export {
  Fragment,
  jsx,
  jsxDEV,
  jsxs,
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type JSX,
} from '../../../vendor/preact';
export type { ComponentProps, ReactElement, ReactNode } from './runtime.preact';
/** Whether the `value` of a `<select>` reaches the HTML a server writes, as the chosen `<option>`. */
export const WRITES_SELECT_VALUE = true as boolean;
