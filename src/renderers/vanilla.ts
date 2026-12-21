/**
 * Framework-free renderer. A story may return an HTML string, a DOM Node,
 * or a function `(el) => void | cleanup` for imperative mounting
 * (works for Web Components, Lit `html` via `render`, Svelte/Vue mount APIs...).
 */
import type { Args, RenderResult, RendererModule } from '../types';

const cleanups = new WeakMap<HTMLElement, () => void>();

export const render: RendererModule['render'] = async (storyFn, el) => {
  cleanups.get(el)?.();
  cleanups.delete(el);
  const result = await storyFn();
  el.replaceChildren();
  if (result == null || result === false) return;
  if (typeof result === 'string') {
    el.innerHTML = result;
  } else if (typeof Node !== 'undefined' && result instanceof Node) {
    el.appendChild(result);
  } else if (typeof result === 'function') {
    const cleanup = (result as (el: HTMLElement) => unknown)(el);
    if (typeof cleanup === 'function') cleanups.set(el, cleanup as () => void);
  } else {
    throw new TypeError(
      `vanilla renderer: unsupported story result (${typeof result}). Return a string, Node or mount function.`,
    );
  }
};

export const unmount: RendererModule['unmount'] = (el) => {
  cleanups.get(el)?.();
  cleanups.delete(el);
  el.replaceChildren();
};

/** `component` may be a function `(args) => string | Node` or a custom element tag name. */
export function defaultRender(component: unknown, args: Args): RenderResult {
  if (typeof component === 'function') return (component as (a: Args) => RenderResult)(args);
  if (typeof component === 'string') {
    const el = document.createElement(component);
    for (const [k, v] of Object.entries(args)) {
      if (typeof v === 'function' && k.startsWith('on'))
        el.addEventListener(k.slice(2).toLowerCase(), v as EventListener);
      else if (typeof v === 'boolean') el.toggleAttribute(k, v);
      else if (v !== undefined && typeof v !== 'object') el.setAttribute(k, String(v));
      else (el as any)[k] = v;
    }
    return el;
  }
  throw new Error('vanilla renderer: `component` must be a function or a custom element tag name');
}

export function sourceSnippet(component: unknown, args: Args): string | undefined {
  if (typeof component !== 'string') return undefined;
  const attrs = Object.entries(args)
    .filter(
      ([, v]) => v !== undefined && v !== false && typeof v !== 'function' && typeof v !== 'object',
    )
    .map(([k, v]) => (v === true ? k : `${k}="${String(v).replaceAll('"', '&quot;')}"`));
  return `<${component}${attrs.length > 0 ? ` ${  attrs.join(' ')}` : ''}></${component}>`;
}
