/**
 * What the viewer needs, in this repository: the Preact that Soroe carries with it, the same one that
 * `@soroe/ui` takes here (`packages/ui/jsx/runtime.soroe.ts`), so that they share the provider. This is
 * the default of `#jsx`.
 */
export {
  Fragment,
  jsx,
  jsxDEV,
  jsxs,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type JSX,
} from '../../../vendor/preact';
export type { ReactElement, ReactNode } from './runtime.preact';
