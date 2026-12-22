/**
 * Vue 3 renderer. A story returns either a VNode (`h(Button, args)`) or a
 * component (`{ components, setup, template }`, the Storybook Vue 3 shape).
 * Single-file components (`.vue`) need the `@soroe/soroe/plugins/vue` bundler plugin.
 *
 * Returning the same component with new args patches it in place (state survives);
 * a new component object per render (the usual `render: (args) => ({ ... })`) remounts it.
 */
import {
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
import type { Args, RenderResult, RendererModule } from '../types';

// Vue's esm-bundler builds read these flags, which bundlers usually define; unset, Vue warns in dev.
const flags: Record<string, unknown> = globalThis;
flags['__VUE_OPTIONS_API__'] ??= true;
flags['__VUE_PROD_DEVTOOLS__'] ??= false;
flags['__VUE_PROD_HYDRATION_MISMATCH_DETAILS__'] ??= false;

type State = { app: App; node: ShallowRef<VNode | null>; failed: Error | undefined };

/** Read through a function: the error handler sets it while `render` awaits. */
const failure = (state: State): Error | undefined => state.failed;
const roots = new WeakMap<HTMLElement, State>();

// Options objects and functional components are both components to Vue; it reports anything else.
const isComponent = (v: unknown): v is Component => typeof v === 'function' || isRecord(v);

function toVNode(result: unknown): VNode | null {
  if (result === null || result === undefined || result === false) return null;
  if (isVNode(result)) return result;
  if (typeof result === 'string') return h('div', { innerHTML: result });
  if (isComponent(result)) return h(result);
  throw new TypeError(`vue renderer: story returned an unrenderable value (${typeof result})`);
}

function mount(el: HTMLElement): State {
  const node = shallowRef<VNode | null>(null);
  const app = createApp(defineComponent({ name: 'StoryRoot', setup: () => () => node.value }));
  const state: State = { app, node, failed: undefined };
  app.config.errorHandler = (error) => {
    state.failed = error instanceof Error ? error : new Error(String(error));
  };
  app.mount(el);
  return state;
}

export const render: RendererModule['render'] = async (storyFn, el) => {
  const state = roots.get(el) ?? mount(el);
  roots.set(el, state);
  state.failed = undefined;
  state.node.value = toVNode(storyFn());
  await nextTick();
  const failed = failure(state);
  if (failed !== undefined) {
    state.node.value = null;
    await nextTick();
    throw failed;
  }
};

export const remountOnUpdate = true;

export const unmount: RendererModule['unmount'] = (el) => {
  roots.get(el)?.app.unmount();
  roots.delete(el);
};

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

export function defaultRender(component: unknown, args: Args): RenderResult {
  if (!isComponent(component) && typeof component !== 'string')
    throw new TypeError('vue renderer: `component` must be a Vue component or a tag name');
  // A `default` arg fills the default slot, the way Storybook's Vue renderer maps slot args
  const { default: slot, ...props }: Record<string, unknown> = args;
  if (slot === undefined || slot === null) return h(component, props);
  const content = isVNode(slot) || typeof slot === 'string' ? slot : JSON.stringify(slot);
  return h(component, props, { default: () => content });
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

export function sourceSnippet(component: unknown, args: Args): string | undefined {
  const tag = componentName(component);
  if (tag === undefined) return undefined;
  const { default: slot, ...rest }: Record<string, unknown> = args;
  const props = Object.entries(rest)
    .filter(([, v]) => v !== undefined && v !== false)
    .map(([k, v]) => propSource(k, v));
  const attrs = props.length > 0 ? ` ${props.join(' ')}` : '';
  if (typeof slot !== 'string') return `<${tag}${attrs} />`;
  return `<${tag}${attrs}>${slot}</${tag}>`;
}

/** Arg types from the component's props and events (docgen at build time, else its runtime props). */
export const extractArgTypes: RendererModule['extractArgTypes'] = vueArgTypes;
