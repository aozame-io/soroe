/**
 * The keyboard in the sidebar tree, as in the tree view pattern of the ARIA Authoring Practices: the
 * tree is one tab stop, ↑ ↓ Home End go through the rows, → opens a branch or goes into it, ← closes
 * it or goes to its parent, and Enter or Space does what a click does. The ⋯ button and the toggle of
 * a story's tests can be reached with Tab from their row only.
 */
import { state } from './state';
import { sidebarBody } from './ui';

import s from './tree.module.css';

const ROW = '[role="treeitem"]';

/** The row that has the tab stop. The rows are drawn without one, so Preact leaves it alone. */
let current: HTMLElement | undefined;
let selected: Element | null = null;

const rowOf = (el: unknown): HTMLElement | null =>
  el instanceof Element ? el.closest<HTMLElement>(ROW) : null;
const parentOf = (row: HTMLElement): HTMLElement | null => rowOf(row.parentElement);

/** The link or button of a row, which a click is for. */
const nodeOf = (row: HTMLElement): HTMLElement | null =>
  row.querySelector<HTMLElement>(`:scope > .${s['row']} > .${s['node']}`);

function setTabStop(row: HTMLElement, on: boolean): void {
  row.tabIndex = on ? 0 : -1;
  for (const button of row.querySelectorAll<HTMLElement>(
    `:scope > .${s['row']} > :is(.${s['row-menu-button']}, .${s['test-toggle']})`,
  ))
    button.tabIndex = on ? 0 : -1;
}

function setCurrent(row: HTMLElement): void {
  if (current !== undefined && current !== row) setTabStop(current, false);
  current = row;
  setTabStop(row, true);
}

/** After the tree was drawn: a newly selected row takes the tab stop, unless the user is in the tree. */
export function syncTreeStop(): void {
  const chosen = rowOf(sidebarBody.querySelector(`.${s['is-selected']}`));
  const changed = chosen !== selected;
  selected = chosen;
  const kept = current?.isConnected === true ? current : undefined;
  const isUsed = kept !== undefined && kept === rowOf(document.activeElement);
  const next =
    changed && !isUsed && chosen !== null
      ? chosen
      : (kept ?? chosen ?? sidebarBody.querySelector<HTMLElement>(ROW));
  if (next !== null) setCurrent(next);
}

/** Moves the focus to the row with the tab stop. False when there is no row. */
export function focusTree(): boolean {
  syncTreeStop();
  if (current?.isConnected !== true) return false;
  current.focus();
  return true;
}

/** The row the focus is in. */
export const focusedRow = (): HTMLElement | null => {
  const row = rowOf(document.activeElement);
  return row !== null && sidebarBody.contains(row) ? row : null;
};

function lastIn(row: HTMLElement): HTMLElement {
  return [...row.querySelectorAll<HTMLElement>(ROW)].at(-1) ?? row;
}

function nextRow(row: HTMLElement): HTMLElement | null {
  const child = row.querySelector<HTMLElement>(ROW);
  if (child !== null) return child;
  for (let at: HTMLElement | null = row; at !== null; at = parentOf(at))
    if (at.nextElementSibling instanceof HTMLElement) return at.nextElementSibling;
  return null;
}

function previousRow(row: HTMLElement): HTMLElement | null {
  const before = row.previousElementSibling;
  return before instanceof HTMLElement ? lastIn(before) : parentOf(row);
}

function toggle(row: HTMLElement): void {
  const toggleTests = row.querySelector<HTMLElement>(
    `:scope > .${s['row']} > .${s['test-toggle']}`,
  );
  (toggleTests ?? nodeOf(row))?.click();
}

const isOpen = (row: HTMLElement): boolean => row.getAttribute('aria-expanded') === 'true';

/** → on a closed branch opens it, on an open one goes to its first row. */
function into(row: HTMLElement): HTMLElement | null {
  if (row.getAttribute('aria-expanded') === 'false') toggle(row);
  else if (isOpen(row)) return row.querySelector<HTMLElement>(ROW);
  return row;
}

/** ← on an open branch closes it, elsewhere goes to the parent. Search results are always open. */
function outOf(row: HTMLElement): HTMLElement | null {
  if (isOpen(row) && state.query === '') {
    toggle(row);
    if (!isOpen(row)) return row;
  }
  return parentOf(row);
}

const MOVES: Partial<Record<string, (row: HTMLElement) => HTMLElement | null>> = {
  ArrowDown: nextRow,
  ArrowUp: previousRow,
  ArrowRight: into,
  ArrowLeft: outOf,
  Home: () => sidebarBody.querySelector<HTMLElement>(ROW),
  End: () => lastIn(sidebarBody),
};

function onKey(e: KeyboardEvent): void {
  const row = rowOf(e.target);
  if (row === null) return;
  if ((e.key === 'Enter' || e.key === ' ') && e.target === row) {
    const { ctrlKey, metaKey, shiftKey } = e;
    nodeOf(row)?.dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey, metaKey, shiftKey }),
    );
  } else {
    // With a modifier they are shortcuts
    const move = e.altKey || e.ctrlKey || e.metaKey || e.shiftKey ? undefined : MOVES[e.key];
    if (move === undefined) return;
    move(row)?.focus();
  }
  e.preventDefault();
  e.stopPropagation();
}

export function listenToTreeKeys(): void {
  sidebarBody.addEventListener('keydown', onKey);
  sidebarBody.addEventListener('focusin', (e) => {
    const row = rowOf(e.target);
    if (row !== null) setCurrent(row);
  });
}
