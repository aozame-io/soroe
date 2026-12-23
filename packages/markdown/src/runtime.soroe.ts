/**
 * What the Markdown parts need, in this repository: the Preact that Soroe carries with it, the same
 * one that `@soroe/ui` takes here (`packages/ui/jsx/runtime.soroe.ts`). This is the default of `#jsx`.
 */
export { Fragment, jsx, jsxDEV, jsxs, useMemo, type JSX } from '../../../vendor/preact';
export type { ReactElement, ReactNode } from './runtime.preact';
