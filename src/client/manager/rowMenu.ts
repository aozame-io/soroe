/**
 * The ⋯ menu of sidebar rows (dev server only), with Storybook's entries: open the story file in the
 * editor, copy the story name, expand or collapse everything in a section, and run the tests of the
 * stories in the row. Ctrl/⌘+Shift+U opens it for the focused row, or for the selected story.
 */
import { jsx, render } from '#preact';
import { menuBody } from '#ui';

import { t } from '../i18n';
import type { App } from './app';
import { openInEditor } from './openInEditor';
import { refEntryOf } from './refs';
import { getConfig } from './registry';
import { RowMenu, type RowMenuItem } from './rowMenuBody';
import { shortcutLabel } from './shortcuts';
import type { TreeNode } from './sidebarTree';
import { config, state, store } from './state';
import { internal_fullStatusStore as fullStatusStore } from './statusApi';
import type { TestScope } from './testScope';
import { canRunTests, onTestState } from './testState';
import { copy, sidebarBody } from './ui';

import s from './rowMenu.module.css';
import tree from './tree.module.css';

type OpenedBy = 'pointer' | 'keyboard';

const goToLabel = (kind: TreeNode['kind']): string | undefined => {
  if (kind === 'docs') return t('Go to page');
  if (kind === 'test') return t('Go to test');
  return kind === 'story' ? t('Go to story') : undefined;
};

const ids = (n: TreeNode): string[] => [
  ...(n.id === undefined ? [] : [n.id]),
  ...n.children.flatMap(ids),
];

/** The file behind a row: the entry's own, or a component's first one. */
function fileOf(n: TreeNode): string | undefined {
  const id = n.id ?? (n.kind === 'component' ? ids(n)[0] : undefined);
  return id === undefined ? undefined : state.index.entries[id]?.importPath;
}

const branches = (n: TreeNode): string[] =>
  n.children.flatMap((c) => (c.id === undefined ? [c.key, ...branches(c)] : []));

function expandItem(app: App, n: TreeNode): RowMenuItem[] {
  const keys = branches(n);
  if (keys.length === 0) return [];
  const collapse = keys.every((k) => state.expanded.has(k));
  const run = (): void => {
    for (const k of keys) {
      if (collapse) state.expanded.delete(k);
      else state.expanded.add(k);
    }
    store.set('expanded', [...state.expanded]);
    app.renderSidebar();
  };
  return [{ title: t(collapse ? 'Collapse all' : 'Expand all'), icon: 'expand', run }];
}

function items(app: App, n: TreeNode, isRoot: boolean, openedBy: OpenedBy): RowMenuItem[] {
  const { id } = n;
  const out: RowMenuItem[] = [];
  const goTo = goToLabel(n.kind);
  if (openedBy === 'keyboard' && id !== undefined && goTo !== undefined)
    out.push({
      title: goTo,
      icon: n.kind === 'docs' ? 'docs' : 'story',
      run: () => app.select(id),
    });
  const file = fileOf(n);
  if (file !== undefined) {
    const keys = getConfig().enableShortcuts === false ? undefined : shortcutLabel('openInEditor');
    const run = (): void => void openInEditor({ file });
    out.push({ title: t('Open in editor'), icon: 'editor', keys, run });
  }
  if (id !== undefined && n.kind !== 'docs') {
    const name = state.index.entries[id]?.exportName ?? '';
    const run = (): void => void copy(name, t('Story name copied'));
    out.push({ title: t('Copy story name'), icon: 'copy', run });
  }
  return isRoot ? [...out, ...expandItem(app, n)] : out;
}

/** The stories to test from the row: its own, or all below it. None for docs pages and `!test` stories. */
function testScope(n: TreeNode): TestScope | undefined {
  if (!canRunTests() || n.kind === 'docs') return undefined;
  const storyIds = ids(n).filter((id) => {
    const entry = state.index.entries[id];
    return entry?.type === 'story' && entry.tags.includes('test');
  });
  return storyIds.length === 0 ? undefined : { kind: n.kind, storyIds };
}

let close = (): void => undefined;

/** Shows the menu under the button. It is outside the tree, which is redrawn at any time. */
function open(app: App, n: TreeNode, isRoot: boolean, button: HTMLElement, by: OpenedBy): void {
  close();
  const menu = menuBody({ class: s['row-menu'], 'aria-label': t('Context menu') });
  const scope = testScope(n);
  const entries = items(app, n, isRoot, by);
  const draw = (): void => render(jsx(RowMenu, { app, items: entries, scope, close }), menu);
  const onPointer = (e: Event): void => {
    if (e.target instanceof Node && !menu.contains(e.target)) close();
  };
  const onKey = (e: KeyboardEvent): void => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (e.key === 'Escape') {
      close();
      button.focus();
    } else if (step === undefined) return;
    else {
      const all = [...menu.querySelectorAll<HTMLElement>('button:not(:disabled)')];
      const at = all.findIndex((el) => el.contains(document.activeElement));
      all.at((at + step) % all.length)?.focus();
    }
    e.preventDefault();
    e.stopPropagation();
  };
  close = () => {
    menu.remove();
    for (const stop of stops) stop();
    button.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', onPointer, true);
    document.removeEventListener('keydown', onKey, true);
    close = () => undefined;
  };
  draw();
  // The tests in it are kept up to date while it is open
  const stops =
    scope === undefined ? [] : [onTestState(draw), fullStatusStore.onAllStatusChange(draw)];
  document.addEventListener('pointerdown', onPointer, true);
  document.addEventListener('keydown', onKey, true);
  button.setAttribute('aria-expanded', 'true');
  document.body.append(menu);
  // Under the button (above it at the bottom of the window), right edges aligned where they fit
  const { right, top, bottom } = button.getBoundingClientRect();
  const { offsetWidth: width, offsetHeight: height } = menu;
  const below = bottom + 2 + height <= innerHeight;
  menu.style.left = `${String(Math.max(8, right - width))}px`;
  menu.style.top = `${String(below ? bottom + 2 : Math.max(8, top - 2 - height))}px`;
  if (by === 'keyboard')
    (menu.querySelector<HTMLElement>('[role="menuitem"]') ?? menu.querySelector('button'))?.focus();
}

const openers = new WeakMap<Element, (by: OpenedBy) => void>();

/** Lets `openRowMenu` open the menu of a row from its button. */
export function registerRowMenu(app: App, n: TreeNode, isRoot: boolean, button: HTMLElement): void {
  openers.set(button, (by) => open(app, n, isRoot, button, by));
}

/** Whether a row has a menu. Not in built catalogs, composed ones, and for groups. */
export function hasRowMenu(app: App, n: TreeNode, isRoot: boolean): boolean {
  const first = ids(n)[0];
  if (!config.dev || (first !== undefined && refEntryOf(first) !== undefined)) return false;
  return items(app, n, isRoot, 'pointer').length > 0 || testScope(n) !== undefined;
}

export const openRowMenuFrom = (button: Element): void => openers.get(button)?.('pointer');

/** Opens the menu of the focused row, or of the selected story. */
export function openRowMenu(): void {
  const focused = document.activeElement?.closest(`.${tree['node']}`);
  const row = focused ?? sidebarBody.querySelector(`.${tree['is-selected']}`);
  const button = row?.parentElement?.querySelector(`:scope > .${tree['row-menu-button']}`);
  if (button instanceof Element) openers.get(button)?.('keyboard');
}
