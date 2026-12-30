/** @jsxRuntime automatic */
/** @jsxImportSource react */
/** React 18/19 renderer. */
import React, {
  Component,
  createElement,
  Fragment,
  isValidElement,
  StrictMode,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { argTypesFromDocgen } from '../../shared/docgen/argTypes';
import { isRecord } from '../../shared/guards';
import type { Args, RenderResult, RendererModule } from '../../shared/types';
import { componentName } from './componentName';
import { valueSource } from './valueSource';

const roots = new WeakMap<HTMLElement, { root: Root; generation: number; failed: boolean }>();

function isReactNode(v: unknown): v is ReactNode {
  if (v === null || v === undefined || Array.isArray(v) || isValidElement(v)) return true;
  return ['string', 'number', 'bigint', 'boolean'].includes(typeof v);
}
const isComponent = (v: unknown): v is ComponentType<Args> | string =>
  typeof v === 'function' || typeof v === 'string' || (isRecord(v) && '$$typeof' in v);

function Committed({
  onCommit,
  children,
}: {
  onCommit: () => void;
  children?: ReactNode;
}): ReactNode {
  useEffect(onCommit);
  return children;
}

function StoryRoot({ storyFn }: { storyFn: () => RenderResult }): ReactNode {
  const node: unknown = storyFn();
  if (isReactNode(node)) return node;
  throw new TypeError(`react renderer: story returned an unrenderable value (${typeof node})`);
}

type BoundaryProps = { children?: ReactNode; onError: (e: unknown) => void };

/** Whether something was thrown is kept apart from what: a story may throw `null` or nothing. */
class ErrorBoundary extends Component<BoundaryProps, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override componentDidCatch(error: unknown): void {
    this.props.onError(error);
  }

  override render(): ReactNode {
    return this.state.failed ? null : this.props.children;
  }
}

/** React re-renders on Bun's Fast Refresh updates by itself. */
export const fastRefresh = true;

let strict = false;

/** Storybook's `framework.options.strictMode`. */
export const configure: NonNullable<RendererModule['configure']> = (options) => {
  strict = options.strictMode === true;
};

export const render: RendererModule['render'] = async (storyFn, el) => {
  const state = roots.get(el) ?? { root: createRoot(el), generation: 0, failed: false };
  roots.set(el, state);
  // Remount only after an error, so component state survives arg changes.
  if (state.failed) {
    state.generation += 1;
    state.failed = false;
  }
  const done = Promise.withResolvers<undefined>();
  const story = (
    <ErrorBoundary
      key={state.generation}
      onError={(e) => {
        state.failed = true;
        done.reject(e);
      }}
    >
      <Committed onCommit={() => done.resolve(undefined)}>
        <StoryRoot storyFn={storyFn} />
      </Committed>
    </ErrorBoundary>
  );
  state.root.render(strict ? <StrictMode>{story}</StrictMode> : story);
  await done.promise;
};

export const unmount: RendererModule['unmount'] = (el) => {
  roots.get(el)?.root.unmount();
  roots.delete(el);
};

export const jsx = true;

export const written: RendererModule['written'] = {
  createElement: (...parts): unknown => Reflect.apply(createElement, undefined, parts),
  Fragment,
  names: { React, useCallback, useEffect, useId, useMemo, useReducer, useRef, useState },
};

export function defaultRender(component: unknown, args: Args): RenderResult {
  if (!isComponent(component))
    throw new TypeError('react renderer: `component` is not a React component');
  return createElement(component, args);
}

function displayName(c: unknown): string | undefined {
  const named = componentName(c);
  if (named !== undefined || !isRecord(c)) return named;
  // forwardRef / memo wrappers
  return displayName(c['render']) ?? displayName(c['type']);
}

const elementSource = (v: unknown): string | undefined =>
  isValidElement(v) ? `<${displayName(v.type) ?? '...'} />` : undefined;

function propSource(k: string, v: unknown): string {
  if (v === true) return k;
  if (typeof v === 'string') return `${k}=${JSON.stringify(v)}`;
  return `${k}={${valueSource(v, elementSource)}}`;
}

export function sourceSnippet(component: unknown, args: Args): string | undefined {
  const tag = displayName(component);
  if (tag === undefined) return undefined;
  const { children, ...rest }: Record<string, unknown> = args;
  const entries = Object.entries(rest).filter(([, v]) => v !== undefined);
  const props = [
    ...entries.filter(([, v]) => typeof v !== 'function').map(([k, v]) => propSource(k, v)),
    ...entries.filter(([, v]) => typeof v === 'function').map(([k]) => `${k}={() => {}}`),
  ];
  const multiline = props.length > 2;
  const attrs = multiline ? `\n  ${props.join('\n  ')}\n` : props.map((p) => ` ${p}`).join('');
  if (children === undefined || children === null)
    return `<${tag}${attrs}${multiline ? '' : ' '}/>`;
  const inner = typeof children === 'string' ? children : '{children}';
  return multiline
    ? `<${tag}${attrs}>\n  ${inner}\n</${tag}>`
    : `<${tag}${attrs}>${inner}</${tag}>`;
}

/** Arg types from the component's props type (`__docgenInfo`, added at build time by docgen/plugin.ts). */
export const extractArgTypes: RendererModule['extractArgTypes'] = argTypesFromDocgen;
