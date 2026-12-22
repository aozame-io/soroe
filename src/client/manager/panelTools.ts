/** Buttons at the end of the addon panel's tab bar: move it to the right / bottom, and hide it. */
import type { App } from './app';
import { icon, type IconName } from './dom';
import { togglePanel, togglePanelPosition } from './layout';
import { shortcutLabel } from './shortcuts';
import { state } from './state';
import { panelTools, toolbar } from './ui';
import { toolButton } from './widgets';

type Buttons = { position: HTMLElement; hide: HTMLElement };

let buttons: Buttons | undefined;

function create(app: App): Buttons {
  const position = toolButton('panelRight', '', () => togglePanelPosition(app));
  position.classList.add('soroe-panel-position');
  const hide = toolButton('close', '', () => {
    togglePanel(app);
    // The button is gone with the panel: go on from the one that brings it back
    toolbar.querySelector<HTMLElement>('[aria-label^="Toggle addons panel"]')?.focus();
  });
  // Neither is a toggle: the label says what the next click does
  for (const button of [position, hide]) button.removeAttribute('aria-pressed');
  panelTools.replaceChildren(position, hide);
  return { position, hide };
}

function label(button: HTMLElement, text: string): void {
  button.title = text;
  button.setAttribute('aria-label', text);
}

/** Updates the buttons in place, so the one just pressed keeps the focus. */
export function renderPanelTools(app: App): void {
  buttons ??= create(app);
  const right = state.panelPosition === 'right';
  const name: IconName = right ? 'panel' : 'panelRight';
  buttons.position.replaceChildren(icon(name));
  label(
    buttons.position,
    `Move addon panel to ${right ? 'bottom' : 'right'} [${shortcutLabel('panelPosition')}]`,
  );
  label(buttons.hide, `Hide addon panel [${shortcutLabel('togglePanel')}]`);
}
