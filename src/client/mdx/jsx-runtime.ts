/**
 * JSX runtime for compiled MDX: builds DOM nodes directly, so MDX pages work with every renderer.
 * Doc blocks return DOM. Any other component (e.g. a React component imported into the page)
 * gets a placeholder that the project's renderer mounts after the page is attached.
 */
import { activeScope } from './scope';

export const Fragment = Symbol.for('web-catalog.mdx.fragment');

const blocks = new WeakSet<object>();

/** Marks a function as a doc block: it returns DOM and is called during the MDX render. */
export function block<P>(fn: (props: P) => Node): (props: P) => Node {
  blocks.add(fn);
  return fn;
}

type Props = Record<string, unknown>;

export function append(parent: Element | DocumentFragment, child: unknown): void {
  if (child === null || child === undefined || typeof child === 'boolean') return;
  if (Array.isArray(child)) {
    for (const c of child) append(parent, c);
  } else if (child instanceof Node) {
    parent.append(child);
  } else if (typeof child === 'string' || typeof child === 'number') {
    parent.append(String(child));
  }
}

function setProp(el: HTMLElement, key: string, value: unknown): void {
  if (key === 'children' || value === null || value === undefined || value === false) return;
  if (key === 'style' && typeof value === 'object') {
    Object.assign(el.style, value);
  } else if (key.startsWith('on') && typeof value === 'function') {
    el.addEventListener(key.slice(2).toLowerCase(), (e) => {
      Reflect.apply(value, undefined, [e]);
    });
  } else if (typeof value === 'string' || typeof value === 'number' || value === true) {
    el.setAttribute(key === 'className' ? 'class' : key, value === true ? '' : String(value));
  }
}

function element(tag: string, props: Props): HTMLElement {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) setProp(el, k, v);
  append(el, props['children']);
  return el;
}

export function jsx(type: unknown, props: Props): Node {
  if (type === Fragment) {
    const frag = document.createDocumentFragment();
    append(frag, props['children']);
    return frag;
  }
  if (typeof type === 'string') return element(type, props);
  if (typeof type === 'function') {
    if (blocks.has(type)) {
      const out = document.createDocumentFragment();
      append(out, Reflect.apply(type, undefined, [props]));
      return out;
    }
    const mount = document.createElement('span');
    mount.className = 'wc-mdx-component';
    activeScope().mountComponent(mount, () => Reflect.apply(type, undefined, [props]));
    return mount;
  }
  throw new TypeError(`Unsupported JSX element type in MDX: ${String(type)}`);
}

/** Same as `jsx`; the compiler uses it for elements with several children. */
export function jsxs(type: unknown, props: Props): Node {
  return jsx(type, props);
}
