/**
 * The ⋯ menu of sidebar rows (dev server only), with Storybook's entries: open the story file in the
 * editor, copy the story name, expand or collapse everything in a section, and run the tests of the
 * stories in the row. Ctrl/⌘+Shift+U opens it for the focused row, or for the selected story.
 */
import { CopyIcon, ExpandIcon, FileIcon, FileTextIcon, PencilIcon } from '#icons';
import { jsx, render } from '#preact';
import { menuBody } from '#ui';
import { menuItemForKey } from '#ui/keys';

import { t } from '../../i18n';
import type { App } from '../app';
import { openInEditor } from '../openInEditor';
import { getConfig } from '../registry';
import { shortcutLabel } from '../settings/shortcuts';
import { config, state, store } from '../state';
import { internal_fullStatusStore as fullStatusStore } from '../statusApi';
import type { TestScope } from '../testing/testScope';
import { canRunTests, onTestState } from '../testing/testState';
import { copy, sidebarBody } from '../ui';
import { refEntryOf } from './refs';
import { RowMenu, type RowMenuItem } from './rowMenuBody';
import type { TreeNode } from './sidebarTree';
import { focusedRow } from './treeKeys';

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
    keys.forEach((k) => {
      if (collapse) state.expanded.delete(k);
      else state.expanded.add(k);
    });
    store.set('expanded', [...state.expanded]);
    app.renderSidebar();
  };
  return [{ title: t(collapse ? 'Collapse all' : 'Expand all'), icon: ExpandIcon, run }];
}

function items(app: App, n: TreeNode, isRoot: boolean, openedBy: OpenedBy): RowMenuItem[] {
  const { id } = n;
  const out: RowMenuItem[] = [];
  const goTo = goToLabel(n.kind);
  if (openedBy === 'keyboard' && id !== undefined && goTo !== undefined)
    out.push({
      title: goTo,
      icon: n.kind === 'docs' ? FileTextIcon : FileIcon,
      run: () => app.select(id),
    });
  const file = fileOf(n);
  if (file !== undefined) {
    const keys = getConfig().enableShortcuts === false ? undefined : shortcutLabel('openInEditor');
    const run = (): void => void openInEditor({ file });
    out.push({ title: t('Open in editor'), icon: PencilIcon, keys, run });
  }
  if (id !== undefined && n.kind !== 'docs') {
    const name = state.index.entries[id]?.exportName ?? '';
    const run = (): void => void copy(name, t('Story name copied'));
    out.push({ title: t('Copy story name'), icon: CopyIcon, run });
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

/** In a box with more than a menu, the arrows and Tab go round all its buttons. */
function buttonForKey(box: HTMLElement, e: KeyboardEvent): HTMLElement | undefined {
  const back = e.key === 'ArrowUp' || (e.key === 'Tab' && e.shiftKey);
  if (!back && e.key !== 'ArrowDown' && e.key !== 'Tab') return menuItemForKey(box, e);
  const all = [...box.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], summary')];
  const at = all.findIndex((el) => el.matches(':focus'));
  return back ? all.at(at <= 0 ? -1 : at - 1) : all[(at + 1) % all.length];
}

let close = (): void => undefined;

/** Shows the menu under the button. It is outside the tree, which is redrawn at any time. */
function open(app: App, n: TreeNode, isRoot: boolean, button: HTMLElement, by: OpenedBy): void {
  close();
  const scope = testScope(n);
  // A menu may only hold menu items: with the tests in it, the box is a dialog with a menu inside
  const role = scope === undefined ? 'menu' : 'dialog';
  const menu = menuBody({ class: s['row-menu'], role, 'aria-label': t('Context menu') });
  const row = button.closest('[role="treeitem"]');
  const focused = document.activeElement;
  const back = focused instanceof HTMLElement && row?.contains(focused) === true ? focused : button;
  const entries = items(app, n, isRoot, by);
  const draw = (): void => render(jsx(RowMenu, { app, items: entries, scope, close }), menu);
  const onPointer = (e: Event): void => {
    if (e.target instanceof Node && !menu.contains(e.target)) close();
  };
  const onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') close();
    else if (e.key === 'Tab' && scope === undefined) {
      close(); // and on from the row
      return;
    } else {
      const next = scope === undefined ? menuItemForKey(menu, e) : buttonForKey(menu, e);
      if (next === undefined) return;
      next.focus();
    }
    e.preventDefault();
    e.stopPropagation();
  };
  const onBlur = (): void => close();
  close = () => {
    const hadFocus = menu.contains(document.activeElement);
    menu.remove();
    stops.forEach((stop) => {
      stop();
    });
    button.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', onPointer, true);
    document.removeEventListener('keydown', onKey, true);
    globalThis.removeEventListener('blur', onBlur);
    close = () => undefined;
    if (hadFocus) back.focus();
  };
  draw();
  // The tests in it are kept up to date while it is open
  const stops =
    scope === undefined ? [] : [onTestState(draw), fullStatusStore.onAllStatusChange(draw)];
  document.addEventListener('pointerdown', onPointer, true);
  document.addEventListener('keydown', onKey, true);
  // A press in the canvas is an event of its document, not of this one: the window loses the focus
  globalThis.addEventListener('blur', onBlur);
  button.setAttribute('aria-expanded', 'true');
  document.body.append(menu);
  // Under the button (above it at the bottom of the window), right edges aligned where they fit
  const { right, top, bottom } = button.getBoundingClientRect();
  const { offsetWidth: width, offsetHeight: height } = menu;
  const below = bottom + 2 + height <= innerHeight;
  menu.style.left = `${String(Math.max(8, right - width))}px`;
  menu.style.top = `${String(below ? bottom + 2 : Math.max(8, top - 2 - height))}px`;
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

/** What the ⋯ button of a row opens. */
export const rowMenuRole = (n: TreeNode): 'dialog' | 'menu' =>
  testScope(n) === undefined ? 'menu' : 'dialog';

export const openRowMenuFrom = (button: Element): void => openers.get(button)?.('pointer');

/** Opens the menu of the focused row, or of the selected story. */
export function openRowMenu(): void {
  const row = focusedRow() ?? sidebarBody.querySelector(`.${tree['is-selected']}`)?.closest('li');
  const button = row?.querySelector(`:scope > .${tree['row']} > .${tree['row-menu-button']}`);
  if (button instanceof Element) openers.get(button)?.('keyboard');
}
