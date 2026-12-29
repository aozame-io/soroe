import { jsx, render } from '#preact';

import type { App } from '../app';
import { BottomBar } from '../bottomBar';
import { arePartsHeld } from '../canvas/steadyParts';
import { PanelTools } from '../panels/panelTools';
import { renderCompare } from '../review/compare';
import { refreshSettings } from '../settings/settings';
import { bottomBar, panelTools, toolbar } from '../ui';
import { Toolbar } from './toolbar';
import { askForToolbar } from './toolbarOnce';

/** What an addon's button keeps when the addon makes it anew. */
function toolOf(el: Element | null): string | undefined {
  if (!(el instanceof HTMLButtonElement) || !toolbar.contains(el)) return undefined;
  return el.dataset['tool'] ?? el.getAttribute('aria-label') ?? undefined;
}

/** In the box, an icon has its name beside it (shell.module.css), without the shortcut. */
function labelTools(): void {
  toolbar
    .querySelectorAll<HTMLElement>('[data-tool-box] :is(button, summary)[aria-label]')
    .forEach((el) => {
      if (el.textContent.trim() === '')
        el.dataset['label'] = el.getAttribute('aria-label')?.replace(/ \[[^\]]*\]/u, '') ?? '';
    });
}

/** Draws the toolbar, the buttons at the end of the panel's tabs and the bar at the bottom. */
function draw(app: App): void {
  const before = document.activeElement;
  const focused = toolOf(before);
  render(jsx(Toolbar, { app }), toolbar);
  labelTools();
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
  if (arePartsHeld()) return;
  askForToolbar(() => {
    draw(app);
    renderCompare(app);
    refreshSettings();
  });
}
