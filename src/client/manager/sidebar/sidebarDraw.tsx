/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** Puts the sidebar tree on the page. */
import { render, type ComponentChildren } from '#preact';

import { Sidebar, type SidebarProps } from './sidebar';

/** Draws the tree in `body`, with `after` below it while it is not filtered. */
export function drawSidebar(body: HTMLElement, p: SidebarProps, after?: ComponentChildren): void {
  render(
    <>
      <Sidebar p={p} />
      {p.matches === null ? after : null}
    </>,
    body,
  );
}
