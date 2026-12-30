/** Reads what draws highlights when the first one is asked for: most stories never have one. */
import {
  HIGHLIGHT,
  REMOVE_HIGHLIGHT,
  RESET_HIGHLIGHT,
  SCROLL_INTO_VIEW,
} from '../../../highlightApi';
import { on, onStory } from '../../../story/run/hub';
import type { HighlightEvent } from './highlightBoxes';

const EVENTS = [HIGHLIGHT, REMOVE_HIGHLIGHT, RESET_HIGHLIGHT, SCROLL_INTO_VIEW] as const;

export function listenForHighlights(): void {
  let missed: HighlightEvent[] = [];
  let loading: Promise<void> | undefined;
  const load = async (): Promise<void> => {
    const { installHighlights } = await import('./highlights');
    offs.forEach((off) => {
      off();
    });
    installHighlights(document, missed);
  };
  const offs = [
    ...EVENTS.map((event) =>
      on(event, (...args: unknown[]) => {
        missed.push({ event, args });
        if (event === HIGHLIGHT || event === SCROLL_INTO_VIEW) loading ??= load();
      }),
    ),
    // Another story comes: what the last one asked for goes with it
    onStory('cleanup', () => {
      missed = [];
    }),
  ];
}
