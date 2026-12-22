/** @jsxRuntime automatic */
/** @jsxImportSource preact */
/**
 * Preact renderer. Stories write JSX with `jsxImportSource: "preact"`
 * (set it in the project's tsconfig.json).
 */
import {
  Component,
  createElement,
  isValidElement,
  render as preactRender,
  type ComponentChild,
  type ComponentChildren,
} from 'preact';
import { useEffect } from 'preact/hooks';

import { argTypesFromDocgen } from '../docgen/argTypes';
import { isRecord } from '../guards';
import type { Args, RenderResult, RendererModule } from '../types';
import { valueSource } from './valueSource';

type State = { generation: number; failed: boolean };
const roots = new WeakMap<HTMLElement, State>();

type Tag = Parameters<typeof createElement>[0];

function isChild(v: unknown): v is ComponentChild {
  if (v === null || v === undefined || Array.isArray(v) || isValidElement(v)) return true;
  return ['string', 'number', 'bigint', 'boolean'].includes(typeof v);
}

// Components are whatever the story author passed as `component`; Preact reports anything it cannot render.
const isTag = (v: unknown): v is Tag => typeof v === 'function' || typeof v === 'string';

function Committed({
  onCommit,
  children,
}: {
  onCommit: () => void;
  children?: ComponentChildren;
}): ComponentChildren {
  useEffect(onCommit);
  return children;
}

function StoryRoot({ storyFn }: { storyFn: () => RenderResult }): ComponentChild {
  const node: unknown = storyFn();
  if (isChild(node)) return node;
  throw new TypeError(`preact renderer: story returned an unrenderable value (${typeof node})`);
}

type BoundaryProps = { children?: ComponentChildren; onError: (e: Error) => void };

class ErrorBoundary extends Component<BoundaryProps, { error: Error | null }> {
  override state: { error: Error | null } = { error: null };

  static override getDerivedStateFromError(error: Error): { error: Error } {
    return { error };
  }

  override componentDidCatch(error: Error): void {
    this.props.onError(error);
  }

  override render(): ComponentChildren {
    return this.state.error === null ? this.props.children : null;
  }
}

export const render: RendererModule['render'] = async (storyFn, el) => {
  const state = roots.get(el) ?? { generation: 0, failed: false };
  roots.set(el, state);
  // Remount only after an error, so component state survives arg changes.
  if (state.failed) {
    state.generation += 1;
    state.failed = false;
  }
  const done = Promise.withResolvers<undefined>();
  preactRender(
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
    </ErrorBoundary>,
    el,
  );
  await done.promise;
};

export const unmount: RendererModule['unmount'] = (el) => {
  if (roots.has(el)) preactRender(null, el);
  roots.delete(el);
};

export function defaultRender(component: unknown, args: Args): RenderResult {
  if (!isTag(component))
    throw new TypeError('preact renderer: `component` must be a component function or a tag name');
  return createElement(component, args);
}

function displayName(c: unknown): string | undefined {
  if (typeof c === 'string') return c;
  if (typeof c !== 'function' && !isRecord(c)) return undefined;
  const named: unknown = Reflect.get(c, 'displayName') ?? Reflect.get(c, 'name');
  return typeof named === 'string' && named !== '' ? named : undefined;
}

const elementSource = (v: unknown): string | undefined =>
  isValidElement(v) ? `<${displayName(v.type) ?? '...'} />` : undefined;

export function sourceSnippet(component: unknown, args: Args): string | undefined {
  const tag = displayName(component);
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
