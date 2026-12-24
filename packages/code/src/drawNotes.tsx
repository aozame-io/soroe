/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CommentToggle, type Comments } from '#soroe-ui';

import type { DrawnNotes } from './drawnNotes';
import { NoteArea, Pins, type NoteAreaProps } from './noteArea';
import type { LinePlace } from './places';

type DrawOptions<Place extends LinePlace, Scroller extends HTMLElement> = Omit<
  NoteAreaProps<Place>,
  'comments' | 'children'
> & {
  comments: Comments<Place> | undefined;
  scrollRef: DrawnNotes<Scroller>['scrollRef'];
};

/** What the lines need of the comments. */
export function drawNotes<Place extends LinePlace, Scroller extends HTMLElement>(
  options: DrawOptions<Place, Scroller>,
): DrawnNotes<Scroller> | undefined {
  const { comments, notes, scrollRef, words, label } = options;
  if (comments === undefined) return undefined;
  return {
    isActive: notes.isActive,
    wanted: notes.wanted,
    pins: (at) => <Pins notes={notes} {...(at === undefined ? {} : { at })} />,
    toggle: <CommentToggle comments={comments} state={notes.state} />,
    around: (scroller) => <NoteArea {...{ comments, notes, words, label }}>{scroller}</NoteArea>,
    scrollRef,
  };
}
