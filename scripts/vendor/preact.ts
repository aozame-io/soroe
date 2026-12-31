/**
 * Entry of vendor/preact.js (scripts/vendor.ts): Preact, for Soroe's own screens (src/ui/manager).
 * Read as `#preact`, also by the JSX of the files that name it as their import source. The Preact of
 * a user's project is another copy, and stays apart.
 */
import { useMemo } from 'preact/hooks';

export { Component, createContext, createElement, options, render } from 'preact';
export { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
export { Fragment, jsx, jsxDEV, jsxs } from 'preact/jsx-runtime';

let ids = 0;
const nextId = (): string => {
  ids += 1;
  return `soroe-id-${String(ids)}`;
};

/**
 * An id for an element. Preact's own counts from the start in each `render`, and Soroe draws its screens
 * in many: two parts would have the same id, and a label would press the wrong one.
 */
export const useId = (): string => useMemo(nextId, []);
