/**
 * Framework-free renderer. A story may return an HTML string, a DOM Node,
 * or a function `(el) => void | cleanup` for imperative mounting
 * (works for Web Components, Lit `html` via `render`, Svelte/Vue mount APIs...).
 */
import type { Args, RenderResult, RendererModule } from '../../shared/types';
import { simulatePageLoad } from '../run/simulatePageLoad';

type MountFn = (el: HTMLElement) => unknown;
type ComponentFn = (args: Args) => RenderResult;

const cleanups = new WeakMap<HTMLElement, () => void>();

// A story's return value is whatever the story author wrote: functions are taken at their word.
const isMountFn = (v: unknown): v is MountFn => typeof v === 'function';
const isCleanup = (v: unknown): v is () => void => typeof v === 'function';
const isComponentFn = (v: unknown): v is ComponentFn => typeof v === 'function';
const isListener = (v: unknown): v is EventListener => typeof v === 'function';

function runCleanup(el: HTMLElement): void {
  cleanups.get(el)?.();
  cleanups.delete(el);
}

export const render: RendererModule['render'] = async (storyFn, el) => {
  runCleanup(el);
  const result: unknown = await storyFn();
  el.replaceChildren();
  if (result === null || result === undefined || result === false) return;
  if (typeof result === 'string') {
    el.innerHTML = result;
    // As Storybook's HTML renderer: the story's <script> tags run, then DOMContentLoaded fires
    simulatePageLoad(el);
  } else if (result instanceof Node) {
    el.append(result);
  } else if (isMountFn(result)) {
    const cleanup = result(el);
    if (isCleanup(cleanup)) cleanups.set(el, cleanup);
  } else {
    throw new TypeError(
      `vanilla renderer: unsupported story result (${typeof result}). Return a string, Node or mount function.`,
    );
  }
};

export const unmount: RendererModule['unmount'] = (el) => {
  runCleanup(el);
  el.replaceChildren();
};

/** `component` may be a function `(args) => string | Node` or a custom element tag name. */
export function defaultRender(component: unknown, args: Args): RenderResult {
  if (isComponentFn(component)) return component(args);
  if (typeof component !== 'string') {
    throw new TypeError(
      'vanilla renderer: `component` must be a function or a custom element tag name',
    );
  }
  const el = document.createElement(component);
  Object.entries(args).forEach(([k, v]) => {
    if (k.startsWith('on') && isListener(v)) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (typeof v === 'boolean') el.toggleAttribute(k, v);
    else if (typeof v === 'string' || typeof v === 'number') el.setAttribute(k, String(v));
    else if (v !== undefined) Reflect.set(el, k, v);
  });
  return el;
}

export function sourceSnippet(component: unknown, args: Args): string | undefined {
  if (typeof component !== 'string') return undefined;
  const attrs = Object.entries(args).flatMap(([k, v]: [string, unknown]) => {
    if (v === true) return [k];
    if (typeof v === 'string' || typeof v === 'number')
      return [`${k}="${String(v).replaceAll('"', '&quot;')}"`];
    return [];
  });
  return `<${component}${attrs.length > 0 ? ` ${attrs.join(' ')}` : ''}></${component}>`;
}
