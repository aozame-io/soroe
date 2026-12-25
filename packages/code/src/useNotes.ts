/** Ties the comments of the app to the lines: where each one is now, what is selected, what is pointed at. */
import { useEffect, useMemo, useRef, useState } from '#jsx';
import {
  useComments,
  type Comments,
  type CommentSpot,
  type CommentsState,
  type CommentThread,
} from '#soroe-ui';

import type { LinePlace, LineSpan, Sheet } from './places';
import { firstInSight, keyAt, lineOf, linesIn, selectedKeys, spotOf } from './selectedLines';

/** How long the selection has to stand still before the button beside it shows, in ms. */
const SETTLE = 200;

/** What a viewer knows about its lines. Each has a key, which is on the page as `data-at`. */
export type Ground<Place extends LinePlace> = {
  /** The text a place is in: a diff has two for each file. */
  sheetOf: (place: Place) => Sheet | undefined;
  /** The key of a line in the same text as this place, or nothing when the viewer does not show it. */
  keyOf: (place: Place, line: number) => string | undefined;
  /** The place of a line, without its text. */
  placeOf: (key: string) => Place;
  /** Where the line stands in the viewer, from the top. */
  orderOf: (key: string) => number;
};

type Located = { span: LineSpan; keys: readonly string[] };

export type Notes<Place extends LinePlace> = {
  state: CommentsState<Place>;
  /** The threads that have their mark at a line. */
  threadsAt: (key: string) => readonly CommentThread<Place>[];
  /** So many marks have room beside each line. */
  room: number;
  /** Whether a line is chosen, commented on right now, or pointed at with the keyboard. */
  isActive: (key: string) => boolean;
  /** Lines that have to be drawn: those with a mark, and the one to show. */
  wanted: ReadonlySet<string>;
  /** Where a thread is now. Undefined when its lines are gone. */
  located: (thread: CommentThread<Place>) => Located | undefined;
  orderOf: (thread: CommentThread<Place>) => number;
  /** Beside the text that is selected, while some is. */
  offer: CommentSpot | undefined;
  /** What is selected in the file, as a place. */
  selected: () => Place | undefined;
  /** The place the arrow keys have come to. */
  pointed: Place | undefined;
  show: (thread: CommentThread<Place>) => void;
};

export function useNotes<Place extends LinePlace>(
  comments: Comments<Place> | undefined,
  scrollerRef: { readonly current: HTMLElement | null },
  ground: Ground<Place>,
): Notes<Place> {
  const state = useComments<Place>();
  const [offer, setOffer] = useState<CommentSpot | undefined>(undefined);
  const [pointedKey, setPointedKey] = useState<string | undefined>(undefined);
  const [showing, setShowing] = useState<{ key: string } | undefined>(undefined);
  const { selected, draft, isPicking } = state;
  const threads = comments?.threads;
  const canAdd = comments?.onAdd !== undefined;

  // An app may make the list anew with every draw: the text is searched again only for other places
  const places = JSON.stringify(threads?.map(({ id, place }) => [id, place]) ?? []);
  const found = useMemo(() => {
    const all = new Map<string, Located>();
    (threads ?? []).forEach(({ id, place }) => {
      const span = ground.sheetOf(place)?.find(place);
      const keys = span === undefined ? [] : keysOf(ground, place, span);
      if (span !== undefined && keys.length > 0) all.set(id, { span, keys });
    });
    return all;
    // oxlint-disable-next-line react/exhaustive-deps -- `places` stands for the threads
  }, [places, ground]);

  const marks = useMemo(() => {
    const byKey = new Map<string, CommentThread<Place>[]>();
    (threads ?? []).forEach((thread) => {
      const key = found.get(thread.id)?.keys[0];
      // One that was dealt with leaves the file, and is back while it is looked at
      if (key === undefined || (thread.resolved === true && thread.id !== selected)) return;
      byKey.set(key, [...(byKey.get(key) ?? []), thread]);
    });
    return byKey;
  }, [threads, found, selected]);

  const active = useMemo(() => {
    const keys = new Set(selected === undefined ? [] : found.get(selected)?.keys);
    const span = draft === undefined ? undefined : ground.sheetOf(draft)?.find(draft);
    if (draft !== undefined && span !== undefined)
      keysOf(ground, draft, span).forEach((key) => {
        keys.add(key);
      });
    if (isPicking && pointedKey !== undefined) keys.add(pointedKey);
    return keys;
  }, [selected, found, draft, ground, isPicking, pointedKey]);

  const wanted = useMemo(
    () => new Set([...marks.keys(), ...(showing === undefined ? [] : [showing.key])]),
    [marks, showing],
  );

  /** A place with its words, from one line to another. Lines of two texts are no place: then the first counts. */
  const placeFrom = (first: string, last: string): Place => {
    const [place, end] = [ground.placeOf(first), ground.placeOf(last)];
    const sheet = ground.sheetOf(place);
    const to = sheet === ground.sheetOf(end) ? Math.max(place.line, end.line) : place.line;
    const quote = sheet?.quoteOf([place.line, to]);
    return quote === undefined ? place : { ...place, quote };
  };
  const chosen = (): Place | undefined => {
    const keys = scrollerRef.current === null ? undefined : selectedKeys(scrollerRef.current);
    return keys === undefined ? undefined : placeFrom(...keys);
  };
  /** For the listeners, which stay while the viewer is drawn again. */
  const nowRef = useRef({ state, placeFrom, chosen });
  useEffect(() => {
    nowRef.current = { state, placeFrom, chosen };
  });

  // After the line is drawn: it may have been far from the window, or folded
  useEffect(() => {
    if (showing !== undefined && scrollerRef.current !== null)
      lineOf(scrollerRef.current, showing.key)?.scrollIntoView({ block: 'center' });
  }, [showing, scrollerRef]);

  // The list that opens takes room from the file: on a phone the line that was pressed would be out of sight
  const [firstActive] = selected === undefined && draft === undefined ? [] : active;
  useEffect(() => {
    if (firstActive !== undefined && scrollerRef.current !== null)
      lineOf(scrollerRef.current, firstActive)?.scrollIntoView({ block: 'nearest' });
  }, [firstActive, scrollerRef]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (scroller === null || !canAdd) return undefined;
    const doc = scroller.ownerDocument;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const later = (): void => {
      clearTimeout(timer);
      setOffer(undefined);
      timer = setTimeout(() => {
        setOffer(selectedKeys(scroller) === undefined ? undefined : spotOf(scroller));
      }, SETTLE);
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
    setPointedKey(firstInSight(scroller));
    const onClick = (event: MouseEvent): void => {
      const { chosen: get, placeFrom: make, state: now } = nowRef.current;
      const key = keyAt(event.target);
      const place = get() ?? (key === undefined ? undefined : make(key, key));
      if (place === undefined) return;
      event.preventDefault();
      event.stopPropagation();
      now.start(place);
    };
    const onKey = (event: KeyboardEvent): void => {
      const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
      if (step === undefined || event.defaultPrevented) return;
      event.preventDefault();
      setPointedKey((before) => {
        const lines = linesIn(scroller);
        const at = lines.findIndex((line) => line.dataset['at'] === before);
        const next = lines[Math.min(lines.length - 1, Math.max(0, at + step))];
        next?.scrollIntoView({ block: 'nearest' });
        return next?.dataset['at'];
      });
    };
    scroller.addEventListener('click', onClick, true);
    scroller.ownerDocument.addEventListener('keydown', onKey);
    return () => {
      scroller.removeEventListener('click', onClick, true);
      scroller.ownerDocument.removeEventListener('keydown', onKey);
    };
  }, [scrollerRef, isPicking, canAdd]);

  return {
    state,
    threadsAt: (key) => marks.get(key) ?? [],
    room: Math.max(1, ...Array.from(marks.values(), ({ length }) => length)),
    isActive: (key) => active.has(key),
    wanted,
    located: ({ id }) => found.get(id),
    orderOf: ({ id }) => {
      const [key] = found.get(id)?.keys ?? [];
      return key === undefined ? Infinity : ground.orderOf(key);
    },
    offer: draft === undefined && !isPicking ? offer : undefined,
    selected: chosen,
    pointed: isPicking && pointedKey !== undefined ? placeFrom(pointedKey, pointedKey) : undefined,
    show: ({ id }) => {
      const [key] = found.get(id)?.keys ?? [];
      if (key !== undefined) setShowing({ key });
    },
  };
}

/** The keys of the lines from the first to the last that the viewer shows. */
function keysOf<Place extends LinePlace>(
  ground: Ground<Place>,
  place: Place,
  [first, last]: LineSpan,
): string[] {
  return Array.from({ length: last - first + 1 }, (_, at) =>
    ground.keyOf(place, first + at),
  ).filter((key) => key !== undefined);
}
