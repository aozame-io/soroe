/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/**
 * The bar at the bottom of a narrow window, as in Storybook: which story this is, which opens the
 * sidebar, and the button of the addon panel, both where the thumb is.
 */
import { PanelBottomIcon, PanelLeftIcon, PanelRightIcon } from '#ui/icons';
import { Button, ToolButton } from '#ui/jsx';

import { t } from '../common/i18n';
import type { App } from './app';
import { Icon } from './icon';
import { revealSidebar, shownParts, togglePanel } from './layout';
import { hasBottomBar } from './narrow';
import { onRight } from './panels/panelSize';
import { shortcutLabel } from './settings/shortcuts';
import { state } from './state';

import s from './shell.module.css';

/** `Button / Primary`; on a page of the UI, what the button opens. */
function currentName(): string {
  const entry =
    state.page === undefined && state.selectedId !== undefined
      ? state.index.entries[state.selectedId]
      : undefined;
  if (entry === undefined) return t('Stories');
  return `${entry.title.split('/').at(-1) ?? entry.title} / ${entry.name}`;
}

export function BottomBar({ app }: { app: App }) {
  if (!hasBottomBar()) return null;
  const name = currentName();
  const label = `${name}: ${t('Show sidebar')}`;
  return (
    <>
      <Button
        emphasis="quiet"
        className={s['current-story']}
        aria-label={label}
        aria-expanded={state.sidebarOpen ? 'true' : 'false'}
        onClick={() => revealSidebar(app)}
      >
        <Icon name={PanelLeftIcon} size="l" />
        <span class={s['current-name']}>{name}</span>
      </Button>
      {state.page === undefined && state.viewMode !== 'docs' ? (
        <ToolButton
          icon={onRight() ? <PanelRightIcon /> : <PanelBottomIcon />}
          label={`${t('Toggle addons panel')} [${shortcutLabel('togglePanel')}]`}
          onClick={() => togglePanel(app)}
          pressed={shownParts().panel}
        />
      ) : null}
    </>
  );
}
