/**
 * Svelte 5 renderer. A story returns `{ Component, props }` (the Storybook Svelte
 * shape); without a render function the meta's `component` gets the args as props.
 * `.svelte` files need the `@soroe/soroe/plugins/svelte` bundler plugin.
 *
 * Props are handed to the component through a reactive map, so new args update
 * the mounted component in place and its state survives.
 */
import { createRawSnippet, mount, tick, unmount as svelteUnmount, type Component } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';

import { registeredName } from '../../shared/csf/componentNames';
import { argTypesFromDocgen } from '../../shared/docgen/argTypes';
import { isRecord } from '../../shared/guards';
import type {
  Args,
  DecoratorPlace,
  Parameters,
  RenderResult,
  RendererModule,
} from '../../shared/types';
import { svelteCsfSnippet } from '../svelteCsf/source';
import { valueSource } from './valueSource';

export { defineMeta, definePreview } from '../svelteCsf';
export type { Args, StoryContext, SvelteMeta, SveltePreview } from '../svelteCsf';

type Mounted = {
  component: Component;
  instance: Record<string, unknown>;
  props: SvelteMap<string | symbol, unknown>;
};
const roots = new WeakMap<HTMLElement, Mounted>();

// Compiled Svelte 5 components are plain functions; Svelte reports anything else when mounting.
const isComponent = (v: unknown): v is Component => typeof v === 'function';

type SvelteStory = { Component: Component; props: Record<string, unknown> };

function toStory(result: unknown): SvelteStory {
  if (isComponent(result)) return { Component: result, props: {} };
  if (isRecord(result)) {
    const { Component: component, props } = result;
    if (isComponent(component))
      return { Component: component, props: isRecord(props) ? props : {} };
  }
  throw new TypeError(
    `svelte renderer: a story must return { Component, props } or a component (got ${typeof result})`,
  );
}

/** A props object whose reads go through a `SvelteMap`, so Svelte tracks them. */
function reactiveProps(map: SvelteMap<string | symbol, unknown>): Record<string, unknown> {
  return new Proxy<Record<string, unknown>>(
    {},
    {
      get: (_, key) => map.get(key),
      has: (_, key) => map.has(key),
      ownKeys: () => [...map.keys()],
      getOwnPropertyDescriptor: (_, key) =>
        map.has(key)
          ? { value: map.get(key), enumerable: true, configurable: true, writable: true }
          : undefined,
    },
  );
}

function sync(map: SvelteMap<string | symbol, unknown>, next: Record<string, unknown>): void {
  [...map.keys()].forEach((key) => {
    if (!Object.hasOwn(next, key)) map.delete(key);
  });
  Object.entries(next).forEach(([key, value]) => {
    if (map.get(key) !== value) map.set(key, value);
  });
}

/**
 * The story inside a decorator's wrapper. It is mounted once, by a snippet that stays the same, so
 * later renders update its props in place and the wrapper has no new `children` to draw.
 */
type Inner = {
  story: () => RenderResult;
  children?: ReturnType<typeof createRawSnippet>;
  mounted?: (Mounted & { node: Element }) | undefined;
};
/** By the element the story is drawn in, then by the decorator's own slot. */
const inners = new WeakMap<HTMLElement, Map<object, Inner>>();

function innerAt(place: DecoratorPlace | undefined): Inner | undefined {
  const el = place?.context.canvasElement;
  if (place === undefined || el === undefined) return undefined;
  const slots = inners.get(el) ?? new Map<object, Inner>();
  inners.set(el, slots);
  const inner = slots.get(place.slot) ?? { story: () => null };
  slots.set(place.slot, inner);
  return inner;
}

function mountInner(inner: Inner, node: Element): void {
  const { Component, props } = toStory(inner.story());
  const map = new SvelteMap<string | symbol, unknown>(Object.entries(props));
  const instance = mount(Component, { target: node, props: reactiveProps(map) });
  inner.mounted = { component: Component, instance, props: map, node };
}

function updateInner(inner: Inner, mounted: NonNullable<Inner['mounted']>): void {
  const { Component, props } = toStory(inner.story());
  if (mounted.component === Component) {
    sync(mounted.props, props);
    return;
  }
  void svelteUnmount(mounted.instance);
  mountInner(inner, mounted.node);
}

function remove(el: HTMLElement): void {
  const mounted = roots.get(el);
  if (mounted !== undefined) void svelteUnmount(mounted.instance);
  roots.delete(el);
}

export const render: RendererModule['render'] = async (storyFn, el) => {
  const { Component, props } = toStory(storyFn());
  const mounted = roots.get(el);
  if (mounted?.component === Component) {
    sync(mounted.props, props);
    await tick();
    return;
  }
  remove(el);
  el.replaceChildren();
  const map = new SvelteMap<string | symbol, unknown>(Object.entries(props));
  const instance = mount(Component, { target: el, props: reactiveProps(map) });
  roots.set(el, { component: Component, instance, props: map });
  await tick();
};

export const remountOnUpdate = true;

export const unmount: RendererModule['unmount'] = (el) => {
  remove(el);
  inners.delete(el);
  el.replaceChildren();
};

/**
 * Storybook's Svelte decorators return a wrapper `{ Component, props }` that renders the story as
 * its `children` (`{@render children()}`): hand it a snippet that mounts the inner story.
 */
export const decorated: NonNullable<RendererModule['decorated']> = (result, story, place) => {
  const wrapper = toStory(result);
  const inner = innerAt(place) ?? { story };
  inner.story = story;
  if (inner.mounted !== undefined) updateInner(inner, inner.mounted);
  inner.children ??= createRawSnippet(() => ({
    render: () => '<div style="display: contents"></div>',
    setup(node) {
      mountInner(inner, node);
      return () => {
        if (inner.mounted !== undefined) void svelteUnmount(inner.mounted.instance);
        inner.mounted = undefined;
      };
    },
  }));
  return { Component: wrapper.Component, props: { ...wrapper.props, children: inner.children } };
};

export function defaultRender(component: unknown, args: Args): RenderResult {
  if (!isComponent(component))
    throw new TypeError('svelte renderer: `component` must be a Svelte component');
  return { Component: component, props: args };
}

function componentName(c: unknown): string | undefined {
  if (!isComponent(c)) return undefined;
  const given = registeredName(c);
  if (given !== undefined) return given;
  // Compiled components are named after their file (`Button.svelte` -> `Button`)
  const { name } = c;
  return name === '' ? undefined : (/[^$](?:.*[^$])?/su.exec(name)?.[0] ?? '');
}

export function sourceSnippet(
  component: unknown,
  args: Args,
  _name?: string,
  parameters: Parameters = {},
): string | undefined {
  // Stories written in Svelte (svelteCsf) bring their markup
  const { __svelteCsf: svelteCsf } = parameters;
  if (isRecord(svelteCsf) && typeof svelteCsf['rawCode'] === 'string')
    return svelteCsfSnippet(svelteCsf['rawCode'], args);
  const tag = componentName(component);
  if (tag === undefined) return undefined;
  const props = Object.entries(args)
    .filter(([, v]) => v !== undefined && v !== false)
    .map(([k, v]) => {
      if (typeof v === 'function') return `${k}={() => {}}`;
      if (v === true) return k;
      if (typeof v === 'string') return `${k}=${JSON.stringify(v)}`;
      return `${k}={${valueSource(v)}}`;
    });
  return `<${tag}${props.length > 0 ? ` ${props.join(' ')}` : ''} />`;
}

/** Arg types from the docgen the Svelte plugin puts on the component. */
export const extractArgTypes: RendererModule['extractArgTypes'] = argTypesFromDocgen;
