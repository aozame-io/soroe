/**
 * The story list of `iframe.html?navigator=true`: what `--preview-only` opens in place of the
 * manager UI, as in Storybook. Plain links, so every story is a fresh page load.
 */
import type { IndexEntry } from '../../types';

type Branch = { title: string; active: boolean; children: (Branch | IndexEntry)[] };

const isBranch = (node: Branch | IndexEntry): node is Branch => 'children' in node;

function toTree(entries: IndexEntry[], current: string): Branch {
  const root: Branch = { title: '', active: true, children: [] };
  for (const entry of entries) {
    let node = root;
    for (const title of entry.title.split('/')) {
      let next = node.children.filter((c) => isBranch(c)).find((c) => c.title === title);
      if (next === undefined) {
        next = { title, active: false, children: [] };
        node.children.push(next);
      }
      next.active ||= entry.id === current;
      node = next;
    }
    node.children.push(entry);
  }
  return root;
}

const pageOf = (entry: IndexEntry): string =>
  `?${new URLSearchParams({ id: entry.id, viewMode: entry.type, navigator: 'true' }).toString()}`;

function listOf(nodes: (Branch | IndexEntry)[], current: string): HTMLUListElement {
  const list = document.createElement('ul');
  for (const node of nodes) {
    const item = document.createElement('li');
    if (isBranch(node)) {
      const details = document.createElement('details');
      details.open = node.active;
      const summary = document.createElement('summary');
      summary.textContent = node.title;
      const children = listOf(node.children, current);
      children.setAttribute('aria-label', node.title);
      details.append(summary, children);
      item.append(details);
    } else {
      const link = document.createElement('a');
      link.href = pageOf(node);
      link.textContent = node.name;
      if (node.id === current) link.setAttribute('aria-current', 'page');
      item.append(link);
    }
    list.append(item);
  }
  return list;
}

// On <html>, not <body>: layouts, backgrounds and the stories' own CSS style the body.
const STYLES = `
html { padding-inline-start: 300px; }
#soroe-navigator {
  position: fixed; inset: 0 auto 0 0; z-index: 1000; box-sizing: border-box; width: 300px;
  overflow-y: auto; padding: 16px; border-right: 1px solid light-dark(#dfe2e6, #3a3f47);
  background: light-dark(#f7f8fa, #1b1e23); color: light-dark(#1d2330, #e6e8eb);
  color-scheme: light dark; font: 14px/1.5 system-ui, sans-serif; text-align: start;
}
#soroe-navigator ul { margin: 0; padding: 0; list-style: none; }
#soroe-navigator ul ul { padding-inline-start: 16px; }
#soroe-navigator summary { padding-block: 4px; cursor: pointer; }
#soroe-navigator a {
  display: block; padding: 4px 8px; border-radius: 4px; color: inherit; text-decoration: none;
}
#soroe-navigator a:hover { background: light-dark(#e9ebef, #2a2e35); }
#soroe-navigator a[aria-current] { background: #5b5bd6; color: #fff; }
`;

/** Adds the list to the page; without a selected entry, goes to the first one. */
export function showNavigator(entries: IndexEntry[], current: string | null): void {
  const [first] = entries;
  if (current === null) {
    if (first !== undefined) globalThis.location.replace(pageOf(first));
    return;
  }
  const nav = document.createElement('nav');
  nav.id = 'soroe-navigator';
  nav.setAttribute('aria-label', 'Story navigation');
  nav.append(listOf(toTree(entries, current).children, current));
  const style = document.createElement('style');
  style.textContent = STYLES;
  document.head.append(style);
  document.body.prepend(nav);
}
