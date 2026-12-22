import { jsx, render } from '#preact';

import type { App } from './app';
import { PanelTools } from './panelTools';
import { Toolbar } from './toolbar';
import { panelTools, toolbar } from './ui';

/** What an addon's button keeps when the addon makes it anew. */
function toolOf(el: Element | null): string | undefined {
  if (!(el instanceof HTMLButtonElement) || !toolbar.contains(el)) return undefined;
  return el.dataset['tool'] ?? el.getAttribute('aria-label') ?? undefined;
}

/** Draws the toolbar and the buttons at the end of the panel's tabs. */
export function renderToolbar(app: App): void {
  const before = document.activeElement;
  const focused = toolOf(before);
  render(jsx(Toolbar, { app }), toolbar);
  // Soroe's own buttons stay in place; those of addons are new elements each time
  if (focused !== undefined && before?.isConnected === false)
    [...toolbar.querySelectorAll('button')]
      .find((b) => toolOf(b) === focused)
      ?.focus({ preventScroll: true });
  render(jsx(PanelTools, { app }), panelTools);
}
