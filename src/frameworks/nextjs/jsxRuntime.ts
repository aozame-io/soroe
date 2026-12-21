import { jsxDEV as reactJsxDEV } from 'react/jsx-dev-runtime';
/**
 * `react/jsx-runtime` and `react/jsx-dev-runtime` for the project's files in a Next.js catalog: the
 * same functions, except that async (server) components become components React can render on the
 * client (./asyncComponents.ts).
 */
import { jsx as reactJsx, jsxs as reactJsxs } from 'react/jsx-runtime';

import { renderable } from './asyncComponents';

type Jsx = typeof reactJsx;

export const jsx: Jsx = (type, props, key) => reactJsx(renderable(type), props, key);
export const jsxs: Jsx = (type, props, key) => reactJsxs(renderable(type), props, key);
export const jsxDEV: typeof reactJsxDEV = (type, props, key, isStatic, source, self) =>
  reactJsxDEV(renderable(type), props, key, isStatic, source, self);
export { Fragment } from 'react/jsx-runtime';
