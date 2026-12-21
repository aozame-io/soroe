/**
 * Lit renderer. A story returns a `html` template (or anything Lit can render:
 * a string, a Node, an array...). Without a render function the meta's `component`
 * is a custom element tag name and the args go onto it as properties: `onFoo`
 * functions listen to the `foo` event, booleans toggle attributes.
 *
 * Re-rendering goes through Lit's own `render`, so elements and their state
 * survive arg changes.
 */
import { nothing, render as litRender, type RootPart } from 'lit';
import { Directive, directive, PartType, type ElementPart, type PartInfo } from 'lit/directive.js';
import { html as staticHtml, unsafeStatic } from 'lit/static-html.js';

import type { Args, RenderResult, RendererModule } from '../types';

/**
 * Lit keeps its bookkeeping on the container, so each mount gets its own
 * `display: contents` box that is thrown away on unmount; whatever else touches
 * the canvas cannot leave Lit with stale markers.
 */
const roots = new WeakMap<HTMLElement, { box: HTMLElement; part: RootPart }>();

// `on*` args are whatever the story author put there: functions are taken at their word.
const isListener = (v: unknown): v is EventListener => typeof v === 'function';

/**
 * Sets args on the element it is bound to. Only args that changed since the last
 * render are written, so state the element changed itself (a typed tag) survives
 * an unrelated arg change.
 */
class SpreadArgs extends Directive {
  private readonly listeners = new Map<string, EventListener>();
  private previous: Args = {};

  constructor(part: PartInfo) {
    super(part);
    if (part.type !== PartType.ELEMENT) throw new Error('spreadArgs only works on an element');
  }

  override render(_args: Args): typeof nothing {
    return nothing;
  }

  override update(part: ElementPart, [args]: [Args]): typeof nothing {
    const { element: el } = part;
    for (const [event, listener] of this.listeners) el.removeEventListener(event, listener);
    this.listeners.clear();
    const { previous } = this;
    this.previous = args;
    for (const [k, v] of Object.entries(args)) {
      if (/^on[A-Z]/u.test(k) && isListener(v)) {
        const event = `${k.charAt(2).toLowerCase()}${k.slice(3)}`;
        el.addEventListener(event, v);
        this.listeners.set(event, v);
      } else if (Object.hasOwn(previous, k) && previous[k] === v) {
        continue;
      } else if (typeof v === 'boolean') {
        el.toggleAttribute(k, v);
        Reflect.set(el, k, v);
      } else {
        Reflect.set(el, k, v);
      }
    }
    return nothing;
  }
}

/** `<my-el ${spreadArgs(args)}>`: binds every arg to the element. */
export const spreadArgs = directive(SpreadArgs);

export const render: RendererModule['render'] = async (storyFn, el) => {
  const result: unknown = storyFn();
  let root = roots.get(el);
  if (root === undefined || !el.contains(root.box)) {
    const box = document.createElement('div');
    box.style.display = 'contents';
    el.replaceChildren(box);
    root = { box, part: litRender(nothing, box) };
    roots.set(el, root);
  }
  litRender(result, root.box);
  // Lit elements render in a microtask after their properties change; wait for them.
  await Promise.all(
    [...el.querySelectorAll('*')].map(async (child) => {
      const done: unknown = Reflect.get(child, 'updateComplete');
      if (done instanceof Promise) await done;
    }),
  );
};

export const unmount: RendererModule['unmount'] = (el) => {
  const root = roots.get(el);
  roots.delete(el);
  if (root === undefined) return;
  root.part.setConnected(false);
  litRender(nothing, root.box);
  root.box.remove();
};

export function defaultRender(component: unknown, args: Args): RenderResult {
  if (typeof component !== 'string' || !/^[a-z][\w.-]*-[\w.-]*$/u.test(component))
    throw new TypeError('lit renderer: `component` must be a custom element tag name (my-element)');
  const tag = unsafeStatic(component);
  return staticHtml`<${tag} ${spreadArgs(args)}></${tag}>`;
}

export function sourceSnippet(component: unknown, args: Args): string | undefined {
  if (typeof component !== 'string') return undefined;
  const attrs = Object.entries(args).flatMap(([k, v]: [string, unknown]) => {
    if (typeof v === 'function') {
      return /^on[A-Z]/u.test(k) ? [`@${k.charAt(2).toLowerCase()}${k.slice(3)}=\${() => {}}`] : [];
    }
    if (v === true) return [`?${k}=\${true}`];
    if (typeof v === 'string') return [`${k}="${v.replaceAll('"', '&quot;')}"`];
    if (v === undefined || v === false) return [];
    return [`.${k}=\${${JSON.stringify(v)}}`];
  });
  const open = attrs.length > 0 ? `<${component} ${attrs.join(' ')}>` : `<${component}>`;
  return `html\`${open}</${component}>\``;
}
