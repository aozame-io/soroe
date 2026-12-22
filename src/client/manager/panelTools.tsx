/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** Buttons at the end of the addon panel's tab bar: move it to the right / bottom, and hide it. */
import { ToolButton } from '#ui/jsx';

import { t } from '../i18n';
import type { App } from './app';
import { togglePanel, togglePanelPosition } from './layout';
import { shortcutLabel } from './shortcuts';
import { state } from './state';
import { toolbar } from './ui';

import s from './shell.module.css';

/** Neither is a toggle: the label says what the next click does. */
export function PanelTools({ app }: { app: App }) {
  const right = state.panelPosition === 'right';
  const position = right ? t('Move addon panel to bottom') : t('Move addon panel to right');
  return (
    <>
      <ToolButton
        icon={right ? 'panel' : 'panelRight'}
        label={`${position} [${shortcutLabel('panelPosition')}]`}
        className={s['panel-position']}
        onClick={() => togglePanelPosition(app)}
      />
      <ToolButton
        icon="close"
        label={`${t('Hide addon panel')} [${shortcutLabel('togglePanel')}]`}
        onClick={() => {
          togglePanel(app);
          // The button is gone with the panel: go on from the one that brings it back
          toolbar
            .querySelector<HTMLElement>(`[aria-label^="${t('Toggle addons panel')}"]`)
            ?.focus();
        }}
      />
    </>
  );
}
