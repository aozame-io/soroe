/**
 * Lit renderer. A story returns a `html` template, a string of HTML or a Node, as in
 * Storybook (or anything else Lit can render: an array...). Without a render function the meta's `component`
 * is a custom element tag name and the args go onto it as properties: `onFoo`
 * functions listen to the `foo` event, booleans toggle attributes. Storybook 11's keys set the
 * rest of the element: `--color`, `header-slot`, `base-part`, `loading-state`, `change-event`.
 *
 * Re-rendering goes through Lit's own `render`, so elements and their state
 * survive arg changes.
 */
import { nothing, render as litRender, type RootPart } from 'lit';
import { Directive, directive, PartType, type ElementPart, type PartInfo } from 'lit/directive.js';
import { html as staticHtml, unsafeStatic } from 'lit/static-html.js';

import { argTypesFromDocgen } from '../../shared/docgen/argTypes';
import { isRecord } from '../../shared/guards';
import type { Args, RenderResult, RendererModule } from '../../shared/types';
import {
  argTarget,
  hookRule,
  listenerEvent,
  litMarkup,
  type ArgTarget,
  type MarkupArg,
} from './litMarkup';
import { valueSource } from './valueSource';

/**
 * Where Lit draws, as Storybook: a template goes into `<div id="root-inner">`, and the element of
 * the default render goes straight into the canvas. Lit keeps its bookkeeping on `holder`: the
 * box, or a fragment whose nodes (Lit's marker first) were moved into the canvas. When something
 * else has emptied the canvas, the next render starts over, so Lit never meets stale markers.
 */
type Root = {
  bare: boolean;
  holder: HTMLElement | DocumentFragment;
  anchor: ChildNode;
  part: RootPart;
};
const roots = new WeakMap<HTMLElement, Root>();
/** What `defaultRender` returned: drawn without the box. */
const bareResults = new WeakSet<object>();

// `on*` args are whatever the story author put there: functions are taken at their word.
const isListener = (v: unknown): v is EventListener => typeof v === 'function';
const isUnset = (v: unknown): boolean => v === undefined || v === null || v === '';
const isPrimitive = (v: unknown): boolean =>
  v === undefined || v === null || (typeof v !== 'object' && typeof v !== 'function');

/** The attributes the element's class watches (`max-count`). */
function observedAttributes(tag: string): readonly unknown[] {
  const cls: unknown = customElements.get(tag);
  const names: unknown = typeof cls === 'function' ? Reflect.get(cls, 'observedAttributes') : [];
  return Array.isArray(names) ? names : [];
}

/** Where an arg goes: the element's own property or attribute of that name first, as Storybook does. */
function targetOf(el: Element, key: string): ArgTarget {
  if (key.startsWith('--') || !(key in el)) {
    if (observedAttributes(el.localName).includes(key)) return { kind: 'attribute', name: key };
    return argTarget(key);
  }
  return { kind: 'value', name: key };
}

/** A slot arg's HTML as nodes for that slot (text gets a `<span>` to carry the slot's name). */
function slotNodes(name: string, html: string): ChildNode[] {
  const template = document.createElement('template');
  template.innerHTML = html;
  const nodes = [...template.content.childNodes];
  if (name === 'default') return nodes;
  return nodes.flatMap((node) => {
    if (node instanceof Element) {
      node.slot = name;
      return [node];
    }
    if ((node.textContent ?? '').trim() === '' || node.nodeType !== Node.TEXT_NODE) return [];
    const span = document.createElement('span');
    span.slot = name;
    span.append(node);
    return [span];
  });
}

/**
 * Sets args on the element it is bound to. Only args that changed since the last
 * render are written, so state the element changed itself (a typed tag) survives
 * an unrelated arg change.
 */
class SpreadArgs extends Directive {
  private readonly listeners = new Map<string, EventListener>();
  private readonly slotted = new Map<string, ChildNode[]>();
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
    this.listeners.forEach((listener, event) => {
      el.removeEventListener(event, listener);
    });
    this.listeners.clear();
    const { previous } = this;
    this.previous = args;
    Object.entries(args).forEach(([k, v]) => {
      const target = targetOf(el, k);
      const event = target.kind === 'event' ? target.name : listenerEvent(k);
      if (event !== undefined && isListener(v)) {
        el.addEventListener(event, v);
        this.listeners.set(event, v);
      } else if (!Object.hasOwn(previous, k) || previous[k] !== v) {
        this.assign(el, target, v);
      }
    });
    return nothing;
  }

  private assign(el: Element, { kind, name }: ArgTarget, v: unknown): void {
    if (kind === 'css') {
      if (el instanceof HTMLElement) el.style.setProperty(name, isUnset(v) ? '' : String(v));
    } else if (kind === 'attribute') {
      if (typeof v === 'boolean') el.toggleAttribute(name, v);
      else if (!isPrimitive(v)) Reflect.set(el, name, v);
      else if (isUnset(v)) el.removeAttribute(name);
      else el.setAttribute(name, String(v));
    } else if (kind === 'slot') {
      const before = this.slotted.get(name) ?? [];
      const nodes = isUnset(v) ? [] : slotNodes(name, String(v));
      before.forEach((node) => {
        if (node.parentNode === el) node.remove();
      });
      el.append(...nodes);
      this.slotted.set(name, nodes);
    } else if (kind === 'value') {
      if (typeof v === 'boolean') el.toggleAttribute(name, v);
      Reflect.set(el, name, v);
    }
    // methods are called, not set; parts and states are style rules (defaultRender)
  }
}

/** `<my-el ${spreadArgs(args)}>`: binds every arg to the element. */
export const spreadArgs = directive(SpreadArgs);

/** Lit elements render in a microtask after their properties change; wait for them. */
async function settled(el: HTMLElement): Promise<void> {
  await Promise.all(
    [...el.querySelectorAll('*')].map(async (child) => {
      const done: unknown = Reflect.get(child, 'updateComplete');
      if (done instanceof Promise) await done;
    }),
  );
}

/**
 * Storybook's cases: a string is the canvas's HTML, a node is its only child, and a template
 * goes into the box. Anything else Lit can render (an array, `nothing`) goes into the box too.
 */
export const render: RendererModule['render'] = async (storyFn, el) => {
  const result: unknown = storyFn();
  if (typeof result === 'string' || result instanceof Node) {
    unmount(el);
    if (typeof result === 'string') el.innerHTML = result;
    else if (el.firstChild !== result || el.childNodes.length !== 1) el.replaceChildren(result);
    await settled(el);
    return;
  }
  const bare = typeof result === 'object' && result !== null && bareResults.has(result);
  let root = roots.get(el);
  if (root?.bare !== bare || root.anchor.parentNode !== el) {
    unmount(el);
    root = open(el, bare);
  }
  litRender(result, root.holder);
  await settled(el);
};

function open(el: HTMLElement, bare: boolean): Root {
  const holder = bare ? document.createDocumentFragment() : document.createElement('div');
  if (holder instanceof HTMLElement) holder.id = 'root-inner';
  const part = litRender(nothing, holder);
  // a fragment hands its nodes over: Lit's marker becomes the canvas's first child
  const anchor = holder instanceof HTMLElement ? holder : (holder.firstChild ?? new Comment());
  el.replaceChildren(holder);
  const root = { bare, holder, anchor, part };
  roots.set(el, root);
  return root;
}

export function unmount(el: HTMLElement): void {
  const root = roots.get(el);
  roots.delete(el);
  if (root === undefined) return;
  root.part.setConnected(false);
  litRender(nothing, root.holder);
  if (root.anchor.parentNode === el) root.anchor.remove();
}

export function defaultRender(component: unknown, args: Args): RenderResult {
  if (typeof component !== 'string' || !/^[a-z][\w.-]*-[\w.-]*$/u.test(component))
    throw new TypeError('lit renderer: `component` must be a custom element tag name (my-element)');
  const tag = unsafeStatic(component);
  const rules = Object.entries(args).flatMap(([k, v]) => {
    const target = argTarget(k);
    return (target.kind === 'part' || target.kind === 'state') && !isUnset(v)
      ? [`:scope > style + ${hookRule(component, target, String(v))}`]
      : [];
  });
  // one template with or without rules, so that a change of args keeps the element
  const style =
    rules.length === 0
      ? nothing
      : staticHtml`<style>${`@scope {\n  ${rules.join('\n  ')}\n}`}</style>`;
  const result = staticHtml`${style}<${tag} ${spreadArgs(args)}></${tag}>`;
  bareResults.add(result);
  return result;
}

/** The attribute a property of the element is set by, from its class (Lit's or a plain one). */
function attributeOf(tag: string, key: string): string | undefined {
  const cls: unknown = customElements.get(tag);
  const properties: unknown =
    typeof cls === 'function' ? Reflect.get(cls, 'elementProperties') : null;
  const options: unknown = properties instanceof Map ? properties.get(key) : undefined;
  if (isRecord(options)) {
    if (options['attribute'] === false || options['state'] === true) return undefined;
    return typeof options['attribute'] === 'string' ? options['attribute'] : key;
  }
  return observedAttributes(tag).includes(key) ? key : undefined;
}

export function sourceSnippet(component: unknown, args: Args): string | undefined {
  if (typeof component !== 'string') return undefined;
  const list = Object.entries(args).map(([key, v]: [string, unknown]): MarkupArg => {
    if (typeof v === 'string') return { key, text: JSON.stringify(v), value: { of: v } };
    if (typeof v === 'number' || typeof v === 'boolean' || v === undefined || v === null)
      return { key, text: String(v), value: { of: v } };
    return { key, text: typeof v === 'object' ? valueSource(v) : '() => {}' };
  });
  return litMarkup(component, list, (key) => attributeOf(component, key));
}

export const extractArgTypes: RendererModule['extractArgTypes'] = argTypesFromDocgen;
