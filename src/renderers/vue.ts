/**
 * Vue 3 renderer. A story returns either a VNode (`h(Button, args)`) or a
 * component (`{ components, setup, template }`, the Storybook Vue 3 shape).
 * Single-file components (`.vue`) need the `@soroe/soroe/plugins/vue` bundler plugin.
 *
 * Returning the same component with new args patches it in place (state survives);
 * a new component object per render (the usual `render: (args) => ({ ... })`) remounts it.
 */
import {
  camelize,
  createApp,
  defineComponent,
  h,
  isVNode,
  nextTick,
  shallowRef,
  type App,
  type Component,
  type ShallowRef,
  type VNode,
} from 'vue';

import { vueArgTypes } from '../docgen/argTypes';
import { isRecord } from '../guards';
import type { Args, RenderResult, RendererModule, StoryContext } from '../types';

// Vue's esm-bundler builds read these flags, which bundlers usually define; unset, Vue warns in dev.
const flags: Record<string, unknown> = globalThis;
flags['__VUE_OPTIONS_API__'] ??= true;
flags['__VUE_PROD_DEVTOOLS__'] ??= false;
flags['__VUE_PROD_HYDRATION_MISMATCH_DETAILS__'] ??= false;

/** What {@link vueRenderer}'s `prepare` gives back: called once the app is on the page, and off it. */
export type Prepared = { mounted: () => void; unmounted: () => void };
/** Sets up a story's app before it is mounted (plugins, `provide`...). */
type Prepare = (app: App, el: HTMLElement, context: StoryContext) => Promise<Prepared>;

/** What {@link setup} takes: it gets every story's app before the app is mounted. */
export type SetupFunction = (app: App, context?: StoryContext) => unknown;

// Kept where Storybook's Vue renderer keeps them, so that two copies of this module share them
const SETUPS = 'PLUGINS_SETUP_FUNCTIONS';
function setups(): Set<SetupFunction> {
  const known: unknown = Reflect.get(globalThis, SETUPS);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Storybook と同じ置き場所で、入れるのは setup() だけ
  if (known instanceof Set) return known as Set<SetupFunction>;
  const made = new Set<SetupFunction>();
  Reflect.set(globalThis, SETUPS, made);
  return made;
}

/**
 * Storybook's `setup()` of `@storybook/vue3`: call it in the preview file to install plugins on
 * the app of every story (`setup((app) => app.use(createPinia()))`).
 */
export function setup(fn: SetupFunction): void {
  setups().add(fn);
}

type State = {
  app: App;
  node: ShallowRef<VNode | null>;
  failed: Error | undefined;
  /** Until the app is mounted, where mounting has to wait. */
  ready: Promise<void> | undefined;
  prepared: Prepared | undefined;
};

/** Read through a function: the error handler sets it while `render` awaits. */
const failure = (state: State): Error | undefined => state.failed;

// Options objects and functional components are both components to Vue; it reports anything else.
const isComponent = (v: unknown): v is Component => typeof v === 'function' || isRecord(v);

function toVNode(result: unknown): VNode | null {
  if (result === null || result === undefined || result === false) return null;
  if (isVNode(result)) return result;
  if (typeof result === 'string') return h('div', { innerHTML: result });
  if (isComponent(result)) return h(result);
  throw new TypeError(`vue renderer: story returned an unrenderable value (${typeof result})`);
}

function createState(): State {
  const node = shallowRef<VNode | null>(null);
  const app = createApp(defineComponent({ name: 'StoryRoot', setup: () => () => node.value }));
  const state: State = { app, node, failed: undefined, ready: undefined, prepared: undefined };
  app.config.errorHandler = (error) => {
    state.failed = error instanceof Error ? error : new Error(String(error));
  };
  return state;
}

/** `render` / `unmount` of a Vue renderer: one app per element, set up by `prepare` if given. */
export function vueRenderer(prepare?: Prepare): Pick<RendererModule, 'render' | 'unmount'> {
  const roots = new WeakMap<HTMLElement, State>();

  function mount(el: HTMLElement, context: StoryContext): State {
    const state = createState();
    roots.set(el, state);
    const installs = [...setups()];
    if (prepare === undefined && installs.length === 0) {
      state.app.mount(el);
      return state;
    }
    state.ready = (async () => {
      const prepared = await prepare?.(state.app, el, context);
      await Promise.all(installs.map((fn) => fn(state.app, context)));
      // The story was left in the meantime
      if (roots.get(el) !== state) {
        prepared?.unmounted();
        return;
      }
      state.prepared = prepared;
      state.app.mount(el);
      prepared?.mounted();
      state.ready = undefined;
    })();
    return state;
  }

  return {
    render: async (storyFn, el, context) => {
      const state = roots.get(el) ?? mount(el, context);
      if (state.ready !== undefined) {
        try {
          await state.ready;
        } catch (error) {
          roots.delete(el);
          throw error;
        }
        if (roots.get(el) !== state) return;
      }
      state.failed = undefined;
      state.node.value = toVNode(storyFn());
      await nextTick();
      const failed = failure(state);
      if (failed !== undefined) {
        state.node.value = null;
        await nextTick();
        throw failed;
      }
    },
    unmount: (el) => {
      const state = roots.get(el);
      roots.delete(el);
      if (state === undefined || state.ready !== undefined) return;
      state.app.unmount();
      state.prepared?.unmounted();
    },
  };
}

export const { render, unmount } = vueRenderer();
export const remountOnUpdate = true;

/**
 * Storybook's Vue decorators return a component whose template places the story with `<story />`
 * (`{ template: '<div class="wrap"><story /></div>' }`): register the inner story as `story`.
 */
export const decorated: NonNullable<RendererModule['decorated']> = (result, story) => {
  if (!isRecord(result) || isVNode(result)) return result;
  const components: unknown = result['components'];
  const inner = defineComponent({ name: 'Story', setup: () => () => toVNode(story()) });
  return { ...result, components: { ...(isRecord(components) ? components : {}), story: inner } };
};

/** The props a component declares (`props: ['a']` or `props: { a: … }`), in camel case. */
function declaredProps(component: unknown): Set<string> {
  const props: unknown = isComponent(component) ? Reflect.get(component, 'props') : undefined;
  const names = Array.isArray(props) ? props : Object.keys(isRecord(props) ? props : {});
  return new Set(names.filter((n) => typeof n === 'string').map((n) => camelize(n)));
}

const isFn = (v: unknown): v is (...args: unknown[]) => unknown => typeof v === 'function';

/** A slot from an arg: a function gets the slot's scope, anything else is the content. */
function slotFn(value: unknown): (...scope: unknown[]) => unknown {
  if (isFn(value)) return (...scope) => value(...scope);
  const content = isVNode(value) || typeof value === 'string' ? value : JSON.stringify(value);
  return () => content;
}

export function defaultRender(component: unknown, args: Args): RenderResult {
  if (!isComponent(component) && typeof component !== 'string')
    throw new TypeError('vue renderer: `component` must be a Vue component or a tag name');
  // As in Storybook's Vue renderer, an arg that is neither a declared prop nor a listener (`onX`)
  // fills the slot of its name: `default`, and named slots such as `footer`
  const declared = declaredProps(component);
  const props: Record<string, unknown> = {};
  const slots: Record<string, (...scope: unknown[]) => unknown> = {};
  for (const [key, value] of Object.entries(args)) {
    const slot = !declared.has(camelize(key)) && !/^on[A-Z]/u.test(key);
    // What can also be an attribute (`class`, `id`, `aria-label`) still goes to the component
    const attribute = key !== 'default' && typeof value !== 'function' && !isVNode(value);
    if (!slot || attribute) props[key] = value;
    if (slot && value !== undefined && value !== null) slots[key] = slotFn(value);
  }
  return Object.keys(slots).length === 0 ? h(component, props) : h(component, props, slots);
}

function componentName(c: unknown): string | undefined {
  if (typeof c === 'string') return c;
  if (!isComponent(c)) return undefined;
  const named: unknown = Reflect.get(c, 'name') ?? Reflect.get(c, '__name');
  if (typeof named === 'string' && named !== '') return named;
  // SFCs compiled by the plugin carry their file path
  const file: unknown = Reflect.get(c, '__file');
  if (typeof file !== 'string') return undefined;
  return /(?<name>[^/\\]+)\.vue$/u.exec(file)?.groups?.['name'];
}

function propSource(k: string, v: unknown): string {
  if (typeof v === 'function') {
    const event = k.replace(/^on(?=[A-Z])/u, '');
    return event === k
      ? `:${k}="() => {}"`
      : `@${event.charAt(0).toLowerCase()}${event.slice(1)}="() => {}"`;
  }
  if (v === true) return k;
  if (typeof v === 'string') return `${k}=${JSON.stringify(v)}`;
  return `:${k}='${JSON.stringify(v)}'`;
}

/** The names of the component's slots, as its docgen lists them. */
function slotNames(component: unknown): string[] {
  const info: unknown = isComponent(component) ? Reflect.get(component, '__docgenInfo') : undefined;
  const slots = isRecord(info) ? info['slots'] : undefined;
  return isRecord(slots) ? Object.keys(slots) : [];
}

export function sourceSnippet(component: unknown, args: Args): string | undefined {
  const tag = componentName(component);
  if (tag === undefined) return undefined;
  const { default: slot, ...rest }: Record<string, unknown> = args;
  // Text given to a named slot is written as `<template #name>`
  const named = slotNames(component).filter((name) => typeof rest[name] === 'string');
  const props = Object.entries(rest)
    .filter(([k, v]) => v !== undefined && v !== false && !named.includes(k))
    .map(([k, v]) => propSource(k, v));
  const attrs = props.length > 0 ? ` ${props.join(' ')}` : '';
  if (named.length > 0) {
    const lines = named.map((name) => `  <template #${name}>${String(rest[name])}</template>`);
    if (typeof slot === 'string') lines.unshift(`  ${slot}`);
    return [`<${tag}${attrs}>`, ...lines, `</${tag}>`].join('\n');
  }
  if (typeof slot !== 'string') return `<${tag}${attrs} />`;
  return `<${tag}${attrs}>${slot}</${tag}>`;
}

/** Arg types from the component's props and events (docgen at build time, else its runtime props). */
export const extractArgTypes: RendererModule['extractArgTypes'] = vueArgTypes;
