/** What is going on with the comments of a viewer: which one is chosen, and what is being written. */
import { useMemo, useState } from '#jsx';

import type { CommentPlace, CommentThread } from './commentTypes';
import { useWords } from './context';

export type CommentsState<Place extends CommentPlace = CommentPlace> = {
  /** Whether the list is beside the file. */
  isOpen: boolean;
  /** Shows the list, or puts it away. What was written in it stays. */
  toggle: () => void;
  /** The id of the thread that is chosen. */
  selected: string | undefined;
  /**
   * Chooses a thread, from its mark in the file: the list opens, and the keyboard goes on in it. With
   * `undefined`, none is chosen.
   */
  select: (id: string | undefined) => void;
  /** The place that is being commented on. Mark it in the file. */
  draft: Place | undefined;
  /** Starts a comment on a place: the list opens with a field for it. */
  start: (place: Place) => void;
  /** Gives the comment up. */
  stop: () => void;
  /** The person was asked to point at a place: the next press on the file is for `start`. */
  isPicking: boolean;
  pick: (isPicking: boolean) => void;
  /** The name of the mark of a thread, for screen readers: `Comment by Ada: Is this right?` */
  nameOf: (thread: CommentThread<Place>) => string;
};

/** What only the list reads. */
export type InnerState = {
  /** The thread that takes the keyboard. Another object each time, also for the same thread. */
  focus: { id: string } | undefined;
  choose: (id: string) => void;
};

const inner = new WeakMap<object, InnerState>();
export const innerOf = (state: object): InnerState | undefined => inner.get(state);

/** The state of the comments in a viewer, for its `CommentArea` and for the marks it draws in the file. */
export function useComments<Place extends CommentPlace = CommentPlace>(): CommentsState<Place> {
  const words = useWords();
  const [isOpen, setIsOpen] = useState(false);
  const [selected, setSelected] = useState<string | undefined>(undefined);
  const [draft, setDraft] = useState<Place | undefined>(undefined);
  const [isPicking, setIsPicking] = useState(false);
  const [focus, setFocus] = useState<{ id: string } | undefined>(undefined);
  return useMemo(() => {
    const state: CommentsState<Place> = {
      isOpen,
      toggle() {
        setIsOpen(!isOpen);
        setIsPicking(false);
      },
      selected,
      select(id) {
        setSelected(id);
        if (id === undefined) return;
        setIsOpen(true);
        setIsPicking(false);
        setFocus({ id });
      },
      draft,
      start(place) {
        setDraft(place);
        setSelected(undefined);
        setIsPicking(false);
        setIsOpen(true);
      },
      stop() {
        setDraft(undefined);
      },
      isPicking,
      pick: setIsPicking,
      nameOf({ entries: [first] }) {
        return words.commentBy(first?.name ?? '', first?.text ?? '');
      },
    };
    inner.set(state, { focus, choose: setSelected });
    return state;
  }, [isOpen, selected, draft, isPicking, focus, words]);
}
