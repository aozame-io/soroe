/** Draws one component of the manager alone, for the states that the whole screens rarely get into. */
import { jsx, render, type ComponentType } from '../../vendor/preact';

let host: HTMLElement | undefined;

/** Draws the component into a box on the page, or updates the one that is there. */
export function draw<P extends object>(component: ComponentType<P>, props: P): void {
  host ??= document.createElement('div');
  if (!host.isConnected) document.body.append(host);
  render(jsx(component, props), host);
}

/** Takes away what was drawn. For `afterEach`. */
export function clear(): void {
  if (host !== undefined) render(null, host);
}

/** The drawn elements that match. */
export const all = (selector: string): HTMLElement[] => [
  ...(host?.querySelectorAll<HTMLElement>(selector) ?? []),
];

export const one = (selector: string): HTMLElement => {
  const [el] = all(selector);
  if (el === undefined) throw new Error(`no ${selector}`);
  return el;
};

export const named = (name: string): HTMLElement => one(`[aria-label="${name}"]`);
