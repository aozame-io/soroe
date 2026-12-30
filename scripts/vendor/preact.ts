/**
 * Entry of vendor/preact.js (scripts/vendor.ts): Preact, for Soroe's own screens (src/client/manager).
 * Read as `#preact`, also by the JSX of the files that name it as their import source. The Preact of
 * a user's project is another copy, and stays apart.
 */
export { Component, createContext, createElement, render } from 'preact';
export {
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'preact/hooks';
export { Fragment, jsx, jsxDEV, jsxs } from 'preact/jsx-runtime';
