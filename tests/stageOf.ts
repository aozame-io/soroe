/** Draws one component alone, for the states that the whole screens rarely get into. */
import type { ComponentType, VNode } from '../vendor/preact';

/** The Preact that the components take: another copy of it does not know their hooks. */
export type Drawing = {
  jsx: <P extends object>(component: ComponentType<P>, props: P) => VNode;
  render: (view: VNode | null, into: HTMLElement) => void;
};

/** What draws with that Preact, and finds what was drawn. */
export function stageOf({ jsx, render }: Drawing) {
  let host: HTMLElement | undefined;

  /** Draws the component into a box on the page, or updates the one that is there. */
  function draw<P extends object>(component: ComponentType<P>, props: P): void {
    host ??= document.createElement('div');
    if (!host.isConnected) document.body.append(host);
    render(jsx(component, props), host);
  }

  /** Takes away what was drawn. For `afterEach`. */
  function clear(): void {
    if (host !== undefined) render(null, host);
  }

  /** The drawn elements that match. */
  const all = (selector: string): HTMLElement[] => [
    ...(host?.querySelectorAll<HTMLElement>(selector) ?? []),
  ];

  const one = (selector: string): HTMLElement => {
    const [el] = all(selector);
    if (el === undefined) throw new Error(`no ${selector}`);
    return el;
  };

  const named = (name: string): HTMLElement => one(`[aria-label="${name}"]`);
  return { draw, clear, all, one, named };
}
