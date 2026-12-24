/** What the components need from the framework, for React. `runtime.preact.ts` has the same for Preact, `runtime.hono.ts` for hono/jsx. */
export {
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from 'react';
/** Whether the `value` of a `<select>` reaches the HTML a server writes, as the chosen `<option>`. */
export const WRITES_SELECT_VALUE = true as boolean;
