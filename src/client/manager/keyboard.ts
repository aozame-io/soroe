/**
 * Keyboard shortcuts with Storybook's defaults (`Alt+F` fullscreen, `Alt+A` panel, `Alt+S`
 * sidebar, `Alt+T` toolbar, `Ctrl/⌘+K` search, `Alt+←/→` story, `Alt+↑/↓` component, `Alt+R`
 * remount, `1`/`2`/`3` focus). Addons add theirs with `api.setAddonShortcut`.
 */
import type { App } from './app';
import { toggleFullscreen, togglePanel, toggleSidebar } from './layout';
import { panelPosition, setPanelPosition } from './managerLayout';
import { addShortcut, findShortcut, getConfig, setConfig } from './registry';
import { controlOrMetaKey, type KeyEventLike } from './shortcut';
import { filterEntries, leafOrder } from './sidebar';
import { state } from './state';
import { iframe, panelBody, search, sidebarBody } from './ui';

function leaves(): ReturnType<typeof leafOrder> {
  const matches = filterEntries(state.index, state.query);
  return leafOrder(state.index).filter((e) => matches === null || matches.has(e.id));
}

function stepStory(app: App, delta: number): void {
  const list = leaves();
  const i = list.findIndex((e) => e.id === state.selectedId);
  const next = list.at((i + delta) % list.length);
  if (next !== undefined) app.select(next.id);
}

function stepComponent(app: App, delta: number): void {
  const list = leaves();
  const titles = [...new Set(list.map((e) => e.title))];
  const current = list.find((e) => e.id === state.selectedId)?.title;
  const title = titles.at((titles.indexOf(current ?? '') + delta) % titles.length);
  const next = list.find((e) => e.title === title);
  if (next !== undefined) app.select(next.id);
}

function focus(el: HTMLElement | null | undefined): void {
  el?.focus();
}

/** Registers the core shortcuts (Storybook's `defaultShortcuts` that apply to this UI). */
export function registerCoreShortcuts(app: App): void {
  const core: [string, string, string[], () => void][] = [
    ['fullScreen', 'Go full screen', ['alt', 'F'], () => toggleFullscreen(app)],
    ['togglePanel', 'Toggle addons', ['alt', 'A'], () => togglePanel(app)],
    ['toggleNav', 'Toggle sidebar', ['alt', 'S'], () => toggleSidebar(app)],
    [
      'panelPosition',
      'Change addons orientation',
      ['alt', 'D'],
      () => {
        setPanelPosition(panelPosition() === 'right' ? 'bottom' : 'right');
      },
    ],
    [
      'toolbar',
      'Toggle canvas toolbar',
      ['alt', 'T'],
      () => {
        setConfig({ showToolbar: getConfig().showToolbar === false });
      },
    ],
    [
      'search',
      'Focus search',
      [controlOrMetaKey(), 'K'],
      () => {
        search.focus();
        search.select();
      },
    ],
    [
      'focusNav',
      'Focus sidebar',
      ['1'],
      () => focus(sidebarBody.querySelector<HTMLElement>('.is-selected') ?? search),
    ],
    ['focusIframe', 'Focus canvas', ['2'], () => iframe.contentWindow?.focus()],
    [
      'focusPanel',
      'Focus addons',
      ['3'],
      () => focus(panelBody.querySelector<HTMLElement>('button, input, select, a')),
    ],
    ['prevComponent', 'Previous component', ['alt', 'ArrowUp'], () => stepComponent(app, -1)],
    ['nextComponent', 'Next component', ['alt', 'ArrowDown'], () => stepComponent(app, 1)],
    ['prevStory', 'Previous story', ['alt', 'ArrowLeft'], () => stepStory(app, -1)],
    ['nextStory', 'Next story', ['alt', 'ArrowRight'], () => stepStory(app, 1)],
    ['remount', 'Remount component', ['alt', 'R'], () => app.post({ type: 'rerun' })],
  ];
  for (const [id, label, keys, run] of core) addShortcut({ id, label, keys, run });
}

/** Runs the shortcut the event triggers. Returns true when one ran. */
export function handleShortcut(e: KeyEventLike): boolean {
  if (getConfig().enableShortcuts === false) return false;
  const shortcut = findShortcut(e);
  shortcut?.run();
  return shortcut !== undefined;
}

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

export function listenToKeyboard(): void {
  document.addEventListener('keydown', (e) => {
    if (isTyping(e.target)) return;
    if (handleShortcut(e)) e.preventDefault();
  });
}
