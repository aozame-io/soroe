/** Opens the search window (./searchWindow.tsx), and what is chosen in it. */
import { jsx } from '#preact';

import type { App } from '../app';
import { openModal } from '../modal';
import { closeNarrowSidebar } from '../sidebar/narrowSidebar';
import { state } from '../state';
import type { SearchRow } from './searchRows';
import { focusSearch } from './searchSections';
import { SearchWindow } from './searchWindow';

/** Where the reader was, for the next result after they have looked at one. */
let left: { query: string; row?: string | undefined } = { query: '' };

function onMove(query: string, row: string | undefined): void {
  left = { query, row };
}

function openRow(app: App, { entry, kind, reveal }: SearchRow): void {
  if (reveal !== undefined) state.reveal = reveal;
  // Without a docs page, the props are in the Controls
  if (kind === 'prop' && entry.type === 'story') state.panelTab = 'controls';
  app.select(entry.id);
  closeNarrowSidebar(app);
}

/** `words`: what was typed elsewhere. Without them, the last search is there, to go on or to be typed over. */
export function openSearch(app: App, words?: string): void {
  if (focusSearch()) return;
  const last = left.query.trim() === '' ? { query: '' } : left;
  openModal((close) =>
    jsx(SearchWindow, {
      start: words === undefined ? last : { query: words },
      onMove,
      onOpen: (row) => openRow(app, row),
      close,
    }),
  );
}
