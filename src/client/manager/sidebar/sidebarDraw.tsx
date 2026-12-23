/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** Puts the sidebar tree on the page. */
import { render, type ComponentChildren } from '#preact';

import { Sidebar, type SidebarProps } from './sidebar';

/** Draws the tree in `body`, with `after` below it; or `instead`, where there is one. */
export function drawSidebar(
  body: HTMLElement,
  p: SidebarProps,
  { after, instead }: { after?: ComponentChildren; instead?: ComponentChildren } = {},
): void {
  render(
    instead ?? (
      <>
        <Sidebar p={p} />
        {after}
      </>
    ),
    body,
  );
}
