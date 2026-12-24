/** Ties the comments of the app to the pages: the marks, what is selected, and where each comment is now. */
import { useEffect, useMemo, useRef, useState } from '#jsx';
import { useComments, type Comments, type CommentsState, type CommentSpot } from '#soroe-ui';

import { MARK_CLASSES } from './classes';
import { createCommentMarks, DRAFT, type CommentMarks, type Mark } from './commentMarks';
import { locateAll, type LocatedAll, type PdfPlace } from './commentPlaces';
import type { Viewer } from './viewer';

type Ref<T> = { current: T };

/** How long the selection has to stand still before the button beside it shows, in ms. */
const SETTLE = 200;
/** Room for the button beside selected text, in CSS pixels. */
const [WIDE, HIGH, GAP] = [130, 44, 8];

const NOWHERE: LocatedAll = new Map();

export type PdfComments = {
  state: CommentsState<PdfPlace>;
  marksRef: Ref<CommentMarks | undefined>;
  located: LocatedAll;
  /** Beside the text that is selected, while some is. */
  offer: CommentSpot | undefined;
  /** Brings the place of a comment into sight. */
  show: (id: string) => void;
};

type Options = {
  comments: Comments<PdfPlace> | undefined;
  scrollerRef: Ref<HTMLElement | null>;
  viewerRef: Ref<Viewer | undefined>;
  /** How many files were opened so far: with each, the places are looked for again. */
  opened: number;
};

/** Where the button goes: below the end of the selection, or above where there is no room. */
function spotOf(scroller: HTMLElement): CommentSpot | undefined {
  const selection = scroller.ownerDocument.getSelection();
  if (selection === null || selection.rangeCount === 0) return undefined;
  const last = [...selection.getRangeAt(0).getClientRects()].findLast((rect) => rect.width > 0);
  if (last === undefined) return undefined;
  const frame = scroller.getBoundingClientRect();
  if (last.bottom < frame.top || last.top > frame.bottom) return undefined;
  const [left, below] = [last.right - frame.left, last.bottom - frame.top + GAP];
  const top = below + HIGH > frame.height ? last.top - frame.top - HIGH : below;
  return {
    left: `${Math.max(GAP, Math.min(left - WIDE / 2, frame.width - WIDE - GAP))}px`,
    top: `${Math.max(GAP, top)}px`,
  };
}

export function usePdfComments(options: Options): PdfComments {
  const { comments, scrollerRef, viewerRef, opened } = options;
  const state = useComments<PdfPlace>();
  const marksRef = useRef<CommentMarks | undefined>(undefined);
  const stateRef = useRef(state);
  const threadsRef = useRef(comments?.threads);
  const [located, setLocated] = useState<LocatedAll>(NOWHERE);
  const [offer, setOffer] = useState<CommentSpot | undefined>(undefined);
  useEffect(() => {
    stateRef.current = state;
    threadsRef.current = comments?.threads;
  });

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (scroller === null) return undefined;
    const made = createCommentMarks(scroller, {
      classes: MARK_CLASSES,
      onPick: (id) => stateRef.current.select(id),
      goTo: (page) => viewerRef.current?.goTo(page),
    });
    marksRef.current = made;
    return () => {
      made.destroy();
      marksRef.current = undefined;
    };
  }, [scrollerRef, viewerRef]);

  const threads = comments?.threads;
  // An app may make the list anew with every draw: the file is read again only for other places
  const places = useMemo(
    () => JSON.stringify(threads?.map(({ id, place }) => ({ id, place })) ?? []),
    [threads],
  );
  useEffect(() => {
    const file = viewerRef.current?.opened()?.file;
    const wanted = threadsRef.current ?? [];
    if (opened === 0 || file === undefined || wanted.length === 0) return undefined;
    let isStale = false;
    void locateAll(wanted, file, setLocated, () => isStale);
    return () => {
      isStale = true;
    };
  }, [places, opened, viewerRef]);

  const { selected, draft, isPicking } = state;
  useEffect(() => {
    const marks = (threads ?? []).flatMap((thread): Mark[] => {
      const [at, isSelected] = [located.get(thread.id), thread.id === selected];
      // One that was dealt with leaves the page, and is back while it is looked at
      if (typeof at !== 'object' || (thread.resolved === true && !isSelected)) return [];
      const { id, place } = thread;
      return [{ id, place, page: at.page, name: state.nameOf(thread), isSelected }];
    });
    if (draft !== undefined)
      marks.push({ id: DRAFT, place: draft, page: draft.page, name: '', isSelected: true });
    marksRef.current?.set(marks);
  }, [threads, located, selected, draft, state]);

  // After the marks: one that was dealt with is marked only now that it is chosen
  const [showing, setShowing] = useState<{ id: string } | undefined>(undefined);
  useEffect(() => {
    if (showing !== undefined) marksRef.current?.show(showing.id);
  }, [showing]);

  const canAdd = comments?.onAdd !== undefined;
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (scroller === null || !canAdd) return undefined;
    const doc = scroller.ownerDocument;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const look = (): void => {
      setOffer(marksRef.current?.selected() === undefined ? undefined : spotOf(scroller));
    };
    const later = (): void => {
      clearTimeout(timer);
      setOffer(undefined);
      timer = setTimeout(look, SETTLE);
    };
    doc.addEventListener('selectionchange', later);
    scroller.addEventListener('scroll', later, { passive: true });
    return () => {
      clearTimeout(timer);
      doc.removeEventListener('selectionchange', later);
      scroller.removeEventListener('scroll', later);
    };
  }, [scrollerRef, canAdd]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (scroller === null || !isPicking || !canAdd) return undefined;
    const onClick = (event: MouseEvent): void => {
      const place = marksRef.current?.selected() ?? marksRef.current?.under(event);
      if (place === undefined) return;
      // Not also a link of the page, or the button of another comment
      event.preventDefault();
      event.stopPropagation();
      stateRef.current.start(place);
    };
    scroller.addEventListener('click', onClick, true);
    return () => scroller.removeEventListener('click', onClick, true);
  }, [scrollerRef, isPicking, canAdd]);

  return {
    state,
    marksRef,
    located,
    offer: draft === undefined ? offer : undefined,
    show: (id) => setShowing({ id }),
  };
}
