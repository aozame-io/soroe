/**
 * React's `jsx-runtime` and `jsx-dev-runtime`, with the texts of the stories in the language of the
 * toolbar (../translated.ts does it for Preact).
 */
import { jsxDEV as ownDev } from 'react/jsx-dev-runtime';
import { jsx as own, jsxs as ownAll } from 'react/jsx-runtime';

import { elementInWords } from '../stories/inWords';

const inWords = (type: unknown, props: unknown): unknown =>
  typeof props === 'object' && props !== null ? elementInWords(type, props) : props;

export const jsx: typeof own = (type, props, key) => own(type, inWords(type, props), key);
export const jsxs: typeof ownAll = (type, props, key) => ownAll(type, inWords(type, props), key);
export const jsxDEV: typeof ownDev = (type, props, ...rest) =>
  ownDev(type, inWords(type, props), ...rest);
export { Fragment } from 'react/jsx-runtime';
