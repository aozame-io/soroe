/**
 * What the Vue renderer keeps of a mounted story, as Storybook's does: a component that a `render`
 * or a decorator returned is mounted once, and later renders reach it through reactive args and
 * globals. So a new arg updates the component on screen, and what the reader did in it stays.
 */
import {
  defineComponent,
  h,
  isVNode,
  shallowReactive,
  shallowRef,
  type Component,
  type VNode,
} from 'vue';

import { isRecord } from '../../shared/guards';
import type { DecoratorPlace, RenderResult, StoryContext } from '../../shared/types';

// Options objects and functional components are both components to Vue; it reports anything else.
export const isComponent = (v: unknown): v is Component => typeof v === 'function' || isRecord(v);

function toVNode(result: unknown): VNode | null {
  if (result === null || result === undefined || result === false) return null;
  if (isVNode(result)) return result;
  if (typeof result === 'string') return h('div', { innerHTML: result });
  if (isComponent(result)) return h(result);
  throw new TypeError(`vue renderer: story returned an unrenderable value (${typeof result})`);
}

/** Counts the renders: a `<story />` inside a decorator reads it, and so draws the story anew. */
const drawn = shallowRef(0);

/** The first component a story returned stays; a VNode or a string is drawn as it is each time. */
function keeper(): (result: unknown) => VNode | null {
  let kept: Component | undefined;
  return (result) => {
    if (isVNode(result) || !isComponent(result)) return toVNode(result);
    kept ??= result;
    return h(kept);
  };
}

type Wrapped = { root: Component; story: () => RenderResult };
/** The decorators' components that are mounted in an element, by the decorator's own slot. */
const wrapped = new WeakMap<HTMLElement, Map<object, Wrapped>>();

/**
 * Storybook's Vue decorators return a component whose template places the story with `<story />`
 * (`{ template: '<div class="wrap"><story /></div>' }`): register the inner story as `story`.
 * The component of the first render stays mounted; later ones only bring the newest inner story.
 */
export function decorated(
  result: RenderResult,
  story: () => RenderResult,
  place?: DecoratorPlace,
): RenderResult {
  if (!isRecord(result) || isVNode(result)) return result;
  const el = place?.context.canvasElement;
  const slots = el === undefined ? undefined : (wrapped.get(el) ?? new Map<object, Wrapped>());
  const before = place === undefined ? undefined : slots?.get(place.slot);
  if (before !== undefined) {
    before.story = story;
    return before.root;
  }
  const components: unknown = result['components'];
  const now: { story: () => RenderResult } = { story };
  const inner = defineComponent({
    name: 'Story',
    setup: () => {
      const keep = keeper();
      return () => {
        void drawn.value;
        return keep(now.story());
      };
    },
  });
  const root = {
    ...result,
    components: { ...(isRecord(components) ? components : {}), story: inner },
  };
  if (el !== undefined && slots !== undefined && place !== undefined) {
    slots.set(place.slot, Object.assign(now, { root }));
    wrapped.set(el, slots);
  }
  return root;
}

function sync(target: Record<string, unknown>, next: Record<string, unknown> = {}): void {
  Object.keys(target).forEach((key) => {
    if (!Object.hasOwn(next, key)) Reflect.deleteProperty(target, key);
  });
  Object.assign(target, next);
}

export type Kept = {
  /** `draw(context, storyFn)`: the node to show for this render. */
  draw: (context: StoryContext, storyFn: () => RenderResult) => VNode | null;
  /** The story the element shows: another one is mounted anew. */
  story: string | undefined;
};

/** For one mounted story. */
export function keptStory(el: HTMLElement, context: StoryContext): Kept {
  const args = shallowReactive<Record<string, unknown>>({});
  const globals = shallowReactive<Record<string, unknown>>({});
  const keep = keeper();
  wrapped.delete(el);
  return {
    story: context.id,
    draw(now, storyFn) {
      sync(args, now.args);
      sync(globals, now.globals);
      // What this render hands out reads the reactive ones, the first render above all
      Object.assign(now, { args, globals });
      const result = storyFn();
      drawn.value += 1;
      return keep(result);
    },
  };
}

/** The element is left: its decorators' components are mounted anew next time. */
export function forget(el: HTMLElement): void {
  wrapped.delete(el);
}
