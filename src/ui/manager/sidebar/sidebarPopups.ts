/** Puts the menu next to the brand, and the tag filter next to the filter by name. */
import { jsx, render } from '#preact';
import { h } from '#ui';

import type { App } from '../app';
import { popup } from '../popup';
import { TagFilter } from '../search/tagFilterPanel';
import { searchRow, sidebarHead } from '../ui';
import { SidebarMenu } from './sidebarMenu';

import filter from '../search/tagFilter.module.css';
import menu from './sidebarMenu.module.css';

export function installSidebarMenu(app: App): void {
  const place = h('div', { class: menu['sidebar-menu'] });
  render(jsx(SidebarMenu, { app }), place);
  sidebarHead.append(place);
}

/** Adds the button; returns a function that redraws it after the selection or index changed. */
export function installTagFilter(app: App): () => void {
  const { el, draw } = popup(filter['filter'], (open, setOpen) =>
    jsx(TagFilter, { app, open, setOpen }),
  );
  searchRow.append(el);
  return draw;
}
