/** React 18/19 renderer. */
import { Component, createElement, isValidElement, useEffect, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import type { Args, RenderResult, RendererModule } from '../types';

const roots = new WeakMap<HTMLElement, { root: Root; generation: number; failed: boolean }>();

function Committed({ onCommit, children }: { onCommit: () => void; children?: ReactNode }) {
  useEffect(onCommit);
  return children;
}

function StoryRoot({ storyFn }: { storyFn: () => RenderResult }) {
  return storyFn() as ReactNode;
}

class ErrorBoundary extends Component<
  { children?: ReactNode; onError: (e: Error) => void },
  { error: Error | null }
> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error) {
    this.props.onError(error);
  }
  render() {
    return this.state.error ? null : this.props.children;
  }
}

export const render: RendererModule['render'] = (storyFn, el) =>
  new Promise<void>((resolve, reject) => {
    let state = roots.get(el);
    if (!state) {
      state = { root: createRoot(el), generation: 0, failed: false };
      roots.set(el, state);
    }
    // Remount only after an error, so component state survives arg changes.
    if (state.failed) {
      state.generation++;
      state.failed = false;
    }
    const s = state;
    s.root.render(
      <ErrorBoundary
        key={s.generation}
        onError={(e) => {
          s.failed = true;
          reject(e);
        }}
      >
        <Committed onCommit={resolve}>
          <StoryRoot storyFn={storyFn} />
        </Committed>
      </ErrorBoundary>,
    );
  });

export const unmount: RendererModule['unmount'] = (el) => {
  roots.get(el)?.root.unmount();
  roots.delete(el);
};

export function defaultRender(component: unknown, args: Args): RenderResult {
  return createElement(component as any, args);
}

export function sourceSnippet(component: unknown, args: Args, _name: string): string | undefined {
  const tag = displayName(component);
  if (!tag) return undefined;
  const { children, ...rest } = args;
  const props = Object.entries(rest)
    .filter(([, v]) => v !== undefined && typeof v !== 'function')
    .map(([k, v]) => {
      if (v === true) return k;
      if (typeof v === 'string') return `${k}=${JSON.stringify(v)}`;
      if (isValidElement(v)) return `${k}={<${displayName(v.type) ?? '...'} />}`;
      return `${k}={${JSON.stringify(v)}}`;
    });
  for (const [k, v] of Object.entries(rest))
    if (typeof v === 'function') props.push(`${k}={() => {}}`);
  const attrs =
    props.length > 2
      ? `\n  ${  props.join('\n  ')  }\n`
      : props.length > 0
        ? ` ${  props.join(' ')}`
        : '';
  if (children === undefined || children === null)
    return `<${tag}${attrs}${props.length > 2 ? '' : ' '}/>`;
  const inner = typeof children === 'string' ? children : '{children}';
  return `<${tag}${attrs}>${props.length > 2 ? '\n  ' : ''}${inner}${props.length > 2 ? '\n' : ''}</${tag}>`;
}

function displayName(c: any): string | undefined {
  if (!c) return undefined;
  if (typeof c === 'string') return c;
  return c.displayName ?? c.name ?? c.render?.displayName ?? c.render?.name ?? c.type?.name;
}
