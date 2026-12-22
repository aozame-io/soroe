/**
 * The ⋯ menu of sidebar rows (dev server only), with Storybook's entries: open the story file in the
 * editor, copy the story name, expand or collapse everything in a section, and run the tests of the
 * stories in the row. Ctrl/⌘+Shift+U opens it for the focused row, or for the selected story.
 */
import { t } from '../i18n';

import './rowMenu.css';
import type { App } from './app';
import { h, icon, type IconName } from './dom';
import { openInEditor } from './openInEditor';
import { refEntryOf } from './refs';
import { getConfig } from './registry';
import { shortcutLabel } from './shortcuts';
import type { TreeNode } from './sidebarTree';
import { config, state, store } from './state';
import { internal_fullStatusStore as fullStatusStore } from './statusApi';
import type { TestScope } from './testResults';
import { canRunTests, onTestState } from './testState';
import { replaceKeepingFocus, testView } from './testView';
import { copy, sidebarBody } from './ui';

type OpenedBy = 'pointer' | 'keyboard';
type Item = { title: string; icon: IconName; run: () => void; keys?: string | undefined };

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

function expandItem(app: App, n: TreeNode): Item[] {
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

function items(app: App, n: TreeNode, isRoot: boolean, openedBy: OpenedBy): Item[] {
  const { id } = n;
  const out: Item[] = [];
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

/** "Run component tests" at the top of the menu, kept up to date while it is open. */
function testSection(app: App, n: TreeNode): { el: HTMLElement; stop: () => void } | undefined {
  const scope = testScope(n);
  if (scope === undefined) return undefined;
  const el = h('div', {
    class: 'soroe-test-section',
    role: 'group',
    'aria-label': t('Component tests'),
  });
  const draw = (): void => replaceKeepingFocus(el, testView(app, { scope }));
  draw();
  const stops = [onTestState(draw), fullStatusStore.onAllStatusChange(draw)];
  return {
    el,
    stop: () => {
      for (const stop of stops) stop();
    },
  };
}

let close = (): void => undefined;

/** Shows the menu under the button. It is outside the tree, which is redrawn at any time. */
function open(app: App, n: TreeNode, isRoot: boolean, button: HTMLElement, by: OpenedBy): void {
  close();
  const entries = items(app, n, isRoot, by).map((it) =>
    h(
      'button',
      {
        class: 'soroe-menu-item soroe-menu-action',
        role: 'menuitem',
        onClick: () => {
          close();
          it.run();
        },
      },
      icon(it.icon, 14),
      h('span', { class: 'soroe-menu-title' }, it.title),
      it.keys === undefined ? null : h('kbd', null, it.keys),
    ),
  );
  const tests = testSection(app, n);
  const menu = h(
    'div',
    { class: 'soroe-menu-body soroe-row-menu', role: 'menu', 'aria-label': t('Context menu') },
    tests?.el,
    entries,
  );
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
    tests?.stop();
    button.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', onPointer, true);
    document.removeEventListener('keydown', onKey, true);
    close = () => undefined;
  };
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
  if (by === 'keyboard') (entries[0] ?? menu.querySelector('button'))?.focus();
}

const openers = new WeakMap<HTMLElement, (by: OpenedBy) => void>();

/** The ⋯ button of a row, or `null` for a row without a menu (built catalogs, composed ones, groups). */
export function rowMenuButton(app: App, n: TreeNode, isRoot: boolean): HTMLElement | null {
  const first = ids(n)[0];
  if (!config.dev || (first !== undefined && refEntryOf(first) !== undefined)) return null;
  if (items(app, n, isRoot, 'pointer').length === 0 && testScope(n) === undefined) return null;
  const button = h(
    'button',
    {
      class: 'soroe-tool soroe-row-menu-button',
      title: t('Open context menu'),
      'aria-label': t('Open context menu'),
      'aria-haspopup': 'menu',
      'aria-expanded': 'false',
      onClick: () => openers.get(button)?.('pointer'),
    },
    icon('ellipsis', 14),
  );
  openers.set(button, (by) => open(app, n, isRoot, button, by));
  return button;
}

/** Opens the menu of the focused row, or of the selected story. */
export function openRowMenu(): void {
  const focused = document.activeElement?.closest<HTMLElement>('.soroe-sidebar-body .soroe-node');
  const row = focused ?? sidebarBody.querySelector<HTMLElement>('.is-selected');
  const button = row?.parentElement?.querySelector<HTMLElement>(':scope > .soroe-row-menu-button');
  if (button instanceof HTMLElement) openers.get(button)?.('keyboard');
}
