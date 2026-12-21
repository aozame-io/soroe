/** @jsxImportSource hono/jsx/dom */
/**
 * hono/jsx renderer (`hono/jsx/dom`). Stories write JSX with
 * `jsxImportSource: "hono/jsx/dom"` (set it in the project's tsconfig.json).
 */
import { createElement, ErrorBoundary, isValidElement, type Child } from 'hono/jsx/dom';
import { createRoot, type Root } from 'hono/jsx/dom/client';

import type { Args, RenderResult, RendererModule } from '../types';

type State = { root: Root; failed: Error | undefined };
const roots = new WeakMap<HTMLElement, State>();

function StoryRoot({ storyFn }: { storyFn: () => RenderResult }): Child {
  return storyFn() as Child;
}

export const render: RendererModule['render'] = (storyFn, el) => {
  const state = roots.get(el) ?? { root: createRoot(el), failed: undefined };
  roots.set(el, state);
  state.failed = undefined;
  state.root.render(
    <ErrorBoundary
      fallback={null}
      onError={(error: Error) => {
        state.failed = error;
      }}
    >
      <StoryRoot storyFn={storyFn} />
    </ErrorBoundary>,
  );
  // hono/jsx/dom commits synchronously and runs effects in a microtask; wait one frame.
  return new Promise<void>((resolve, reject) => {
    requestAnimationFrame(() => {
      if (state.failed) reject(state.failed);
      else resolve();
    });
  });
};

export const unmount: RendererModule['unmount'] = (el) => {
  roots.get(el)?.root.unmount();
  roots.delete(el);
};

export function defaultRender(component: unknown, args: Args): RenderResult {
  return createElement(component as Parameters<typeof createElement>[0], args);
}

export function sourceSnippet(component: unknown, args: Args): string | undefined {
  const tag =
    typeof component === 'function'
      ? component.name
      : typeof component === 'string'
        ? component
        : undefined;
  if (tag === undefined || tag === '') return undefined;
  const { children, ...rest } = args;
  const props = Object.entries(rest)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => {
      if (typeof v === 'function') return `${k}={() => {}}`;
      if (v === true) return k;
      if (typeof v === 'string') return `${k}=${JSON.stringify(v)}`;
      if (isValidElement(v)) return `${k}={<... />}`;
      return `${k}={${JSON.stringify(v)}}`;
    });
  const attrs = props.length > 0 ? ` ${props.join(' ')}` : '';
  if (children === undefined || children === null) return `<${tag}${attrs} />`;
  return `<${tag}${attrs}>${typeof children === 'string' ? children : '{children}'}</${tag}>`;
}
