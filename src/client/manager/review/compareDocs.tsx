/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** What the comparison draws for a docs page: its bar, and its changed lines over the canvas. */
import type { VNode } from '#preact';

import { docsPage } from './docsChanges';
import { DocsBar, DocsLayer, type DocsView } from './docsCompare';

/** It stays from page to page. */
let view: DocsView = 'changes';

/** Nothing when there is no docs page to compare on screen. No `lines` while it shows the page itself. */
export function docsParts(
  redraw: () => void,
  onSource: (id: string) => void,
): { bar: VNode; lines: VNode | undefined } | undefined {
  const page = docsPage();
  if (page === undefined) return undefined;
  const onView = (next: DocsView): void => {
    view = next;
    redraw();
  };
  const isShown = page.kind === 'changed' && view === 'changes';
  return {
    bar: <DocsBar page={page} view={view} onView={onView} onSource={onSource} />,
    lines: isShown ? <DocsLayer change={page.change} /> : undefined,
  };
}
