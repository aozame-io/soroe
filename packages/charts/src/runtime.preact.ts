/** What the charts need from Preact, under React's names and without preact/compat (`runtime.react.ts`). */
import type { ComponentChildren } from 'preact';
import type { JSX } from 'preact/jsx-runtime';

export { useEffect, useId, useRef, useState } from 'preact/hooks';
// The JSX runtime too (`#jsx/jsx-runtime`), so that where Preact comes from is said only here
export { Fragment, jsx, jsxDEV, jsxs, type JSX } from 'preact/jsx-runtime';
export type ReactElement = JSX.Element;
export type ReactNode = ComponentChildren;
