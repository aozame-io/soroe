/** @jsxRuntime automatic */
/** @jsxImportSource hono/jsx/dom */
/**
 * hono/jsx renderer (`hono/jsx/dom`). Stories write JSX with
 * `jsxImportSource: "hono/jsx/dom"` (set it in the project's tsconfig.json).
 */
import {
  createElement,
  ErrorBoundary,
  Fragment,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useReducer,
  useRef,
  useState,
  type Child,
} from 'hono/jsx/dom';
import { createRoot, type Root } from 'hono/jsx/dom/client';

import { argTypesFromDocgen } from '../../shared/docgen/argTypes';
import type { Args, RenderResult, RendererModule } from '../../shared/types';
import { componentName } from './componentName';
import { valueSource } from './valueSource';

type State = { root: Root; failed: Error | undefined };
const roots = new WeakMap<HTMLElement, State>();

type Tag = Parameters<typeof createElement>[0];

function isChild(v: unknown): v is Child {
  if (v === null || v === undefined || Array.isArray(v) || isValidElement(v)) return true;
  return ['string', 'number', 'bigint', 'boolean'].includes(typeof v);
}

// Components are whatever the story author passed as `component`; hono reports anything it cannot render.
const isTag = (v: unknown): v is Tag => typeof v === 'function' || typeof v === 'string';

function StoryRoot({ storyFn }: { storyFn: () => RenderResult }): Child {
  const node: unknown = storyFn();
  if (isChild(node)) return node;
  throw new TypeError(`hono renderer: story returned an unrenderable value (${typeof node})`);
}

export const render: RendererModule['render'] = async (storyFn, el) => {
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
  const frame = Promise.withResolvers<undefined>();
  requestAnimationFrame(() => {
    if (state.failed === undefined) {
      frame.resolve(undefined);
      return;
    }
    // hono/jsx keeps what was drawn before the error: the error is shown in its place, not beside it
    state.root.unmount();
    roots.delete(el);
    el.replaceChildren();
    frame.reject(state.failed);
  });
  await frame.promise;
};

export const unmount: RendererModule['unmount'] = (el) => {
  roots.get(el)?.root.unmount();
  roots.delete(el);
};

export const jsx = true;

export const written: RendererModule['written'] = {
  createElement: (...parts): unknown => Reflect.apply(createElement, undefined, parts),
  Fragment,
  names: { Fragment, useCallback, useEffect, useId, useMemo, useReducer, useRef, useState },
};

export function defaultRender(component: unknown, args: Args): RenderResult {
  if (!isTag(component))
    throw new TypeError('hono renderer: `component` must be a component function or a tag name');
  return createElement(component, args);
}

const elementSource = (v: unknown): string | undefined =>
  isValidElement(v) ? '<... />' : undefined;

export function sourceSnippet(component: unknown, args: Args): string | undefined {
  const tag = componentName(component);
  if (tag === undefined) return undefined;
  const { children, ...rest }: Record<string, unknown> = args;
  const props = Object.entries(rest)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => {
      if (typeof v === 'function') return `${k}={() => {}}`;
      if (v === true) return k;
      if (typeof v === 'string') return `${k}=${JSON.stringify(v)}`;
      return `${k}={${valueSource(v, elementSource)}}`;
    });
  const attrs = props.length > 0 ? ` ${props.join(' ')}` : '';
  if (children === undefined || children === null) return `<${tag}${attrs} />`;
  return `<${tag}${attrs}>${typeof children === 'string' ? children : '{children}'}</${tag}>`;
}

/** Arg types from the component's props type (`__docgenInfo`, added at build time by docgen/plugin.ts). */
export const extractArgTypes: RendererModule['extractArgTypes'] = argTypesFromDocgen;
