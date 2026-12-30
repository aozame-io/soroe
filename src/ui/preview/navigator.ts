/**
 * The story list of `iframe.html?navigator=true`: what `--preview-only` opens in place of the
 * manager UI, as in Storybook. Plain links, so every story is a fresh page load.
 */
import { disclosure } from '#ui';

import type { IndexEntry } from '../../shared/types';
import { addFonts } from '../common/fonts';

import s from './navigator.module.css';

type Branch = { title: string; active: boolean; children: (Branch | IndexEntry)[] };

const isBranch = (node: Branch | IndexEntry): node is Branch => 'children' in node;

function toTree(entries: IndexEntry[], current: string): Branch {
  const root: Branch = { title: '', active: true, children: [] };
  entries.forEach((entry) => {
    let node = root;
    entry.title.split('/').forEach((title) => {
      let next = node.children.filter((c) => isBranch(c)).find((c) => c.title === title);
      if (next === undefined) {
        next = { title, active: false, children: [] };
        node.children.push(next);
      }
      next.active ||= entry.id === current;
      node = next;
    });
    node.children.push(entry);
  });
  return root;
}

const pageOf = (entry: IndexEntry): string =>
  `?${new URLSearchParams({ id: entry.id, viewMode: entry.type, navigator: 'true' }).toString()}`;

function listOf(nodes: (Branch | IndexEntry)[], current: string): HTMLUListElement {
  const list = document.createElement('ul');
  nodes.forEach((node) => {
    const item = document.createElement('li');
    if (isBranch(node)) {
      const children = listOf(node.children, current);
      children.setAttribute('aria-label', node.title);
      item.append(disclosure({ title: node.title, open: node.active }, children));
    } else {
      const link = document.createElement('a');
      link.href = pageOf(node);
      link.textContent = node.name;
      if (node.id === current) link.setAttribute('aria-current', 'page');
      item.append(link);
    }
    list.append(item);
  });
  return list;
}

/** Adds the list to the page; without a selected entry, goes to the first one. */
export function showNavigator(entries: IndexEntry[], current: string | null): void {
  const [first] = entries;
  if (current === null) {
    if (first !== undefined) globalThis.location.replace(pageOf(first));
    return;
  }
  const nav = document.createElement('nav');
  addFonts();
  nav.className = s['navigator'] ?? '';
  nav.dataset['soroeTheme'] = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  nav.setAttribute('aria-label', 'Story navigation');
  nav.append(listOf(toTree(entries, current).children, current));
  document.documentElement.classList.add(s['with-navigator'] ?? 'with-navigator');
  document.body.prepend(nav);
}
