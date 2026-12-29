/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** Puts the sidebar tree on the page. */
import { render, type ComponentChildren } from '#preact';

import { keepPlace } from './reveal';
import { Sidebar, type SidebarProps } from './sidebar';

/** Draws the tree in `body`, with `after` below it while it is not filtered. */
export function drawSidebar(body: HTMLElement, p: SidebarProps, after?: ComponentChildren): void {
  keepPlace(body, p.matches === null, () => {
    render(
      <>
        <Sidebar p={p} />
        {p.matches === null ? after : null}
      </>,
      body,
    );
  });
}
