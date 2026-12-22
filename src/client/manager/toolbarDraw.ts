import { jsx, render } from '#preact';

import type { App } from './app';
import { BottomBar } from './bottomBar';
import { renderCompare } from './compare';
import { PanelTools } from './panelTools';
import { refreshSettings } from './settings';
import { Toolbar } from './toolbar';
import { askForToolbar } from './toolbarOnce';
import { bottomBar, panelTools, toolbar } from './ui';

/** What an addon's button keeps when the addon makes it anew. */
function toolOf(el: Element | null): string | undefined {
  if (!(el instanceof HTMLButtonElement) || !toolbar.contains(el)) return undefined;
  return el.dataset['tool'] ?? el.getAttribute('aria-label') ?? undefined;
}

/** Draws the toolbar, the buttons at the end of the panel's tabs and the bar at the bottom. */
function draw(app: App): void {
  const before = document.activeElement;
  const focused = toolOf(before);
  render(jsx(Toolbar, { app }), toolbar);
  // Soroe's own buttons stay in place; those of addons are new elements each time
  if (focused !== undefined && before?.isConnected === false)
    [...toolbar.querySelectorAll('button')]
      .find((b) => toolOf(b) === focused)
      ?.focus({ preventScroll: true });
  render(jsx(PanelTools, { app }), panelTools);
  render(jsx(BottomBar, { app }), bottomBar);
}

/** The toolbar and what shows the same choices: the comparison and the settings page. */
export function renderToolbar(app: App): void {
  askForToolbar(() => {
    draw(app);
    renderCompare(app);
    refreshSettings();
  });
}
