import { tool } from '#ui';

import { t } from '../../i18n';
/**
 * The sidebar in a narrow window lies over all the rest, so, as in Storybook, it starts closed, and
 * picking a story, its close button or a tap beside it closes it. The addon panel starts closed too.
 */
import { icon } from '../../icons';
import type { App } from '../app';
import { applyLayout } from '../layout';
import { isNarrow, onNarrowChange } from '../narrow';
import { getConfig } from '../registry';
import { state, store } from '../state';
import { app as root, main as mainEl, sidebarHead } from '../ui';

import s from '../shell.module.css';

export function closeNarrowSidebar(app: App): void {
  if (!isNarrow() || !state.sidebarOpen) return;
  state.sidebarOpen = false;
  applyLayout(app);
}

/** Whether a part is open in a wide window: as the user left it, else as configured. */
function openWhenWide(key: 'sidebarOpen' | 'panelOpen', configured = true): boolean {
  const stored = store.get(key);
  return typeof stored === 'boolean' ? stored : configured;
}

export function listenToNarrow(app: App): void {
  sidebarHead.append(
    tool(
      {
        class: s['close-sidebar'],
        title: t('Hide sidebar'),
        'aria-label': t('Hide sidebar'),
        onClick: () => closeNarrowSidebar(app),
      },
      icon('close', 'l'),
    ),
  );
  // What the backdrop covers is inert: the tap reaches what holds it
  root.addEventListener('click', (e) => {
    if (e.target === mainEl || e.target === root) closeNarrowSidebar(app);
  });
  onNarrowChange(
    () => {
      const { showNav, showPanel } = getConfig();
      state.sidebarOpen = !isNarrow() && openWhenWide('sidebarOpen', showNav);
      state.panelOpen = !isNarrow() && openWhenWide('panelOpen', showPanel);
      applyLayout(app);
    },
    () => applyLayout(app),
  );
}
