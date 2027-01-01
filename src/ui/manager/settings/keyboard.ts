/** Storybook's default keyboard shortcuts, bound to manager actions. */
import type { IndexEntry } from '../../../shared/types';
import { t } from '../../common/i18n';
import type { App } from '../app';
import {
  exitFullscreen,
  toggleFullscreen,
  togglePanel,
  togglePanelPosition,
  toggleSidebar,
  toggleToolbar,
} from '../layout';
import { isNarrow } from '../narrow';
import { openSelectedInEditor } from '../openInEditor';
import { findShortcut, getConfig } from '../registry';
import { openSearch } from '../search/openSearch';
import { sidebarIndex } from '../search/tagFilter';
import { linkToCopy } from '../shareLink';
import { closeNarrowSidebar } from '../sidebar/narrowSidebar';
import { rootRules } from '../sidebar/refs';
import { openRowMenu } from '../sidebar/rowMenu';
import { branchKeys, filterComponents, leafOrder } from '../sidebar/sidebarTree';
import { focusTree } from '../sidebar/treeKeys';
import { state, store } from '../state';
import { remount } from '../toolbar/autoplay';
import { copy, iframe, panelBody } from '../ui';
import { iframeUrl } from '../url';
import { moveLandmark } from './landmarks';
import { closeSettings, isSettings, openSettings } from './settings';
import { type KeyCombo, matchShortcut, type ShortcutAction } from './shortcuts';

function visibleLeaves(): IndexEntry[] {
  const index = sidebarIndex();
  const matches = filterComponents(index, state.query);
  return leafOrder(index, rootRules()).filter((e) => matches === null || matches.has(e.id));
}

/** Alt+←/→: previous / next story in sidebar order. */
function stepStory(app: App, delta: number): void {
  const leaves = visibleLeaves();
  const i = leaves.findIndex((e) => e.id === state.selectedId);
  const next = leaves.at((i + delta) % leaves.length);
  if (next !== undefined) app.select(next.id);
}

/** Alt+↑/↓: first entry of the previous / next component. */
function stepComponent(app: App, delta: number): void {
  const firsts = visibleLeaves().filter((e, i, all) => all[i - 1]?.title !== e.title);
  const current =
    state.selectedId === undefined ? undefined : state.index.entries[state.selectedId];
  const i = firsts.findIndex((e) => e.title === current?.title);
  const next = firsts.at((i + delta) % firsts.length);
  if (next !== undefined) app.select(next.id);
}

function setExpanded(app: App, keys: string[]): void {
  state.expanded = new Set(keys);
  store.set('expanded', keys);
  app.renderSidebar();
}

// ---------- keyboard (Storybook's default shortcuts) ----------
export function actions(app: App): Record<ShortcutAction, () => void> {
  return {
    fullScreen: () => toggleFullscreen(app),
    togglePanel: () => togglePanel(app),
    panelPosition: () => togglePanelPosition(app),
    toggleNav: () => toggleSidebar(app),
    toolbar: () => toggleToolbar(app),
    search: () => openSearch(app),
    focusNav: () => void focusTree(),
    focusIframe: () => iframe.focus(),
    focusPanel: () => panelBody.querySelector<HTMLElement>('button, input, select, a')?.focus(),
    prevComponent: () => stepComponent(app, -1),
    nextComponent: () => stepComponent(app, 1),
    prevStory: () => stepStory(app, -1),
    nextStory: () => stepStory(app, 1),
    collapseAll: () => setExpanded(app, []),
    expandAll: () => setExpanded(app, branchKeys(state.index)),
    contextMenu: openRowMenu,
    remount: () => remount(app),
    openInIsolation: () => {
      globalThis.open(iframeUrl(), '_blank');
    },
    copyStoryLink: () => void copy(linkToCopy(), t('Link copied')),
    shortcutsPage: () => openSettings(app, 'shortcuts'),
    aboutPage: () => openSettings(app, 'about'),
    openInEditor: openSelectedInEditor,
    goToPreviousLandmark: () => moveLandmark(-1),
    goToNextLandmark: () => moveLandmark(1),
    escape: () => {
      if (isSettings(state.page)) closeSettings(app);
      else if (isNarrow() && state.sidebarOpen) closeNarrowSidebar(app);
      else exitFullscreen(app);
    },
  };
}

/** Runs the core action (Storybook's defaults) or an addon's `setAddonShortcut` for the combo. */
export function handleShortcut(app: App, combo: KeyCombo): boolean {
  if (getConfig().enableShortcuts === false) return false;
  const action = matchShortcut(combo);
  if (action !== undefined) {
    actions(app)[action]();
    return true;
  }
  const addon = findShortcut(combo);
  addon?.run();
  return addon !== undefined;
}

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

/** Escape closes an open popover first. The browser does it, unless the event is taken. */
const closesPopover = (e: KeyboardEvent): boolean =>
  e.key === 'Escape' && document.querySelector('[popover="auto"]:popover-open') !== null;

export function installKeyboard(app: App): void {
  document.addEventListener('keydown', (e) => {
    const combo = {
      key: e.key,
      code: e.code,
      alt: e.altKey,
      shift: e.shiftKey,
      meta: e.metaKey || e.ctrlKey,
    };
    // ⌘K still works while typing; everything else waits until typing stops.
    if (isTyping(e.target) && matchShortcut(combo) !== 'search') return;
    if (!closesPopover(e) && handleShortcut(app, combo)) e.preventDefault();
  });
}
