/** Buttons at the end of the addon panel's tab bar: move it to the right / bottom, and hide it. */
import { icon, toggleClass, toolButton, type IconName } from '#ui';

import { t } from '../i18n';
import type { App } from './app';
import { togglePanel, togglePanelPosition } from './layout';
import { shortcutLabel } from './shortcuts';
import { state } from './state';
import { panelTools, toolbar } from './ui';

import s from './shell.module.css';

type Buttons = { position: HTMLElement; hide: HTMLElement };

let buttons: Buttons | undefined;

function create(app: App): Buttons {
  const position = toolButton('panelRight', '', () => togglePanelPosition(app));
  toggleClass(position, s['panel-position'], true);
  const hide = toolButton('close', '', () => {
    togglePanel(app);
    // The button is gone with the panel: go on from the one that brings it back
    toolbar.querySelector<HTMLElement>(`[aria-label^="${t('Toggle addons panel')}"]`)?.focus();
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
  buttons.position.replaceChildren(icon(name, 'l'));
  label(
    buttons.position,
    `${right ? t('Move addon panel to bottom') : t('Move addon panel to right')} [${shortcutLabel('panelPosition')}]`,
  );
  label(buttons.hide, `${t('Hide addon panel')} [${shortcutLabel('togglePanel')}]`);
}
