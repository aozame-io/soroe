/** Ties the comments of the app to the text: the marks, what is selected, and where each comment is now. */
import { useEffect, useMemo, useRef, useState } from '#jsx';
import {
  useComments,
  type Comments,
  type CommentsState,
  type CommentSpot,
  type CommentThread,
} from '#soroe-ui';

import {
  locateAll,
  placeUnder,
  readText,
  selectedPlace,
  type DocxPlace,
  type DocxText,
  type Located,
  type LocatedAll,
} from './docxPlaces';
import { linesOf, remarksOf, spotOf, type Remark } from './docxRemarks';

type Ref<T> = { current: T };

/** How long the selection has to stand still before the button beside it shows, in ms. */
const SETTLE = 200;
const NOWHERE: LocatedAll = new Map();

export type DocxComments = {
  state: CommentsState<DocxPlace>;
  located: LocatedAll;
  remarks: readonly Remark[];
  /** Beside the text that is selected, while some is. */
  offer: CommentSpot | undefined;
  /** Brings the place of a comment into sight. */
  show: (id: string) => void;
  /** Starts a comment on what is selected, or else asks for a place. */
  begin: () => void;
  /** The paragraph at the top of the window, for a comment without pointing. */
  top: DocxPlace | undefined;
};

type Options = {
  comments: Comments<DocxPlace> | undefined;
  /** The open file: with another one, the places are looked for again. */
  file: object | undefined;
  /** What scrolls, and in it the sheet with the text. */
  deskRef: Ref<HTMLElement | null>;
  paperRef: Ref<HTMLElement | null>;
};

/** What is selected on the paper, if it is there at all. */
function selectionOn(paper: HTMLElement): Selection | undefined {
  const selection = paper.ownerDocument.getSelection();
  return selection !== null &&
    selection.rangeCount > 0 &&
    !selection.isCollapsed &&
    selection.getRangeAt(0).intersectsNode(paper)
    ? selection
    : undefined;
}

/** Looks for places until it is told to stop. */
function search(
  wanted: readonly Pick<CommentThread<DocxPlace>, 'id' | 'place'>[],
  text: DocxText,
  onFound: (located: LocatedAll) => void,
): () => void {
  const giveUp = new AbortController();
  const run = async (): Promise<void> => {
    try {
      const found = await locateAll(wanted, text, giveUp.signal);
      if (!giveUp.signal.aborted) onFound(found);
    } catch (error) {
      if (!giveUp.signal.aborted) throw error;
    }
  };
  void run();
  return () => giveUp.abort();
}

export function useDocxComments(options: Options): DocxComments {
  const { comments, file, deskRef, paperRef } = options;
  const state = useComments<DocxPlace>();
  const stateRef = useRef(state);
  const threadsRef = useRef(comments?.threads);
  const textRef = useRef<{ file: object | undefined; text: DocxText } | undefined>(undefined);
  const [located, setLocated] = useState<LocatedAll>(NOWHERE);
  const [drafted, setDrafted] = useState<Located | undefined>(undefined);
  const [remarks, setRemarks] = useState<readonly Remark[]>([]);
  const [offer, setOffer] = useState<CommentSpot | undefined>(undefined);
  const [top, setTop] = useState<DocxPlace | undefined>(undefined);
  useEffect(() => {
    stateRef.current = state;
    threadsRef.current = comments?.threads;
  });

  /** The text is read once for each file, and only when a comment needs it. */
  const readRef = useRef((from: object | undefined): DocxText | undefined => {
    const paper = paperRef.current;
    if (paper === null || from === undefined) return undefined;
    if (textRef.current?.file !== from) textRef.current = { file: from, text: readText(paper) };
    return textRef.current.text;
  });

  const threads = comments?.threads;
  // An app may make the list anew with every draw: the file is searched again only for other places
  const places = useMemo(
    () => JSON.stringify(threads?.map(({ id, place }) => ({ id, place })) ?? []),
    [threads],
  );
  useEffect(() => {
    const wanted = threadsRef.current ?? [];
    const text = wanted.length === 0 ? undefined : readRef.current(file);
    if (text === undefined) {
      setLocated(NOWHERE);
      return undefined;
    }
    return search(wanted, text, setLocated);
  }, [places, file]);

  const { selected, draft, isPicking } = state;
  useEffect(() => {
    setDrafted(undefined);
    const text = draft === undefined ? undefined : readRef.current(file);
    if (draft === undefined || text === undefined) return undefined;
    return search([{ id: '', place: draft }], text, (found) => {
      const at = found.get('');
      setDrafted(at === 'lost' ? undefined : at);
    });
  }, [draft, file]);

  useEffect(() => {
    const paper = paperRef.current;
    const wanted = (threads ?? []).flatMap((thread) => {
      const [at, isSelected] = [located.get(thread.id), thread.id === selected];
      // One that was dealt with leaves the text, and is back while it is looked at
      if (typeof at !== 'object' || (thread.resolved === true && !isSelected)) return [];
      return [{ thread, isSelected, at }];
    });
    const all =
      drafted === undefined
        ? wanted
        : [...wanted, { thread: undefined, isSelected: true, at: drafted }];
    const text = all.length === 0 ? undefined : readRef.current(file);
    if (paper === null || text === undefined) {
      setRemarks((now) => (now.length === 0 ? now : []));
      return undefined;
    }
    const draw = (): void => setRemarks(remarksOf(all, text, paper));
    draw();
    // What is further up gets its real height when it comes into sight, and pictures come late. To measure
    // may change the height again, so it waits for the next frame
    let frame = 0;
    const watcher = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    });
    watcher.observe(paper);
    return () => {
      cancelAnimationFrame(frame);
      watcher.disconnect();
    };
  }, [threads, located, selected, drafted, file, paperRef]);

  const show = (id: string): void => {
    const [desk, text, at] = [deskRef.current, readRef.current(file), located.get(id)];
    if (desk === null || text === undefined || typeof at !== 'object') return;
    const bringIn = (): void => {
      const box =
        (at.part === undefined ? undefined : linesOf(text, at.part)[0]) ??
        text.blocks[at.block - 1]?.element.getBoundingClientRect();
      if (box === undefined) return;
      const frame = desk.getBoundingClientRect();
      if (box.top < frame.top || box.bottom > frame.bottom)
        desk.scrollTop += box.top - frame.top - desk.clientHeight / 3;
    };
    bringIn();
    // What was not laid out until now has its real height a frame later
    requestAnimationFrame(bringIn);
  };

  const canAdd = comments?.onAdd !== undefined && file !== undefined;
  useEffect(() => {
    const [desk, paper] = [deskRef.current, paperRef.current];
    if (desk === null || paper === null || !canAdd) return undefined;
    const doc = desk.ownerDocument;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const look = (): void => {
      const range = selectionOn(paper)?.getRangeAt(0);
      setOffer(range === undefined ? undefined : spotOf(desk, range));
    };
    const later = (): void => {
      clearTimeout(timer);
      setOffer(undefined);
      timer = setTimeout(look, SETTLE);
    };
    doc.addEventListener('selectionchange', later);
    desk.addEventListener('scroll', later, { passive: true });
    return () => {
      clearTimeout(timer);
      doc.removeEventListener('selectionchange', later);
      desk.removeEventListener('scroll', later);
    };
  }, [deskRef, paperRef, canAdd, file]);

  const selection = (): DocxPlace | undefined => {
    const [paper, text] = [paperRef.current, readRef.current(file)];
    const chosen = paper === null ? undefined : selectionOn(paper);
    return chosen === undefined || text === undefined ? undefined : selectedPlace(chosen, text);
  };

  useEffect(() => {
    const desk = deskRef.current;
    if (desk === null || !isPicking || !canAdd) return undefined;
    const onClick = (event: MouseEvent): void => {
      const [paper, text] = [paperRef.current, readRef.current(file)];
      if (paper === null || text === undefined || !(event.target instanceof Element)) return;
      const chosen = selectionOn(paper);
      const place =
        (chosen === undefined ? undefined : selectedPlace(chosen, text)) ??
        placeUnder(event.target, text);
      if (place === undefined) return;
      // Not also a link of the file, or the button of another comment
      event.preventDefault();
      event.stopPropagation();
      stateRef.current.start(place);
    };
    desk.addEventListener('click', onClick, true);
    return () => desk.removeEventListener('click', onClick, true);
  }, [deskRef, paperRef, isPicking, canAdd, file]);

  // A press on the colored words is one on their button. The color itself lets the text be selected
  useEffect(() => {
    const [desk, paper] = [deskRef.current, paperRef.current];
    if (desk === null || paper === null || remarks.length === 0) return undefined;
    const onClick = (event: MouseEvent): void => {
      if (event.defaultPrevented || selectionOn(paper) !== undefined) return;
      if (event.target instanceof Element && event.target.closest('a, button') !== null) return;
      const corner = paper.getBoundingClientRect();
      const [x, y] = [event.clientX - corner.left, event.clientY - corner.top];
      const hit = remarks.find(
        ({ thread, lines }) =>
          thread !== undefined &&
          lines.some(
            ({ left, top: from, width, height }) =>
              x >= left && x < left + width && y >= from && y < from + height,
          ),
      );
      if (hit?.thread !== undefined) stateRef.current.select(hit.thread.id);
    };
    desk.addEventListener('click', onClick);
    return () => desk.removeEventListener('click', onClick);
  }, [deskRef, paperRef, remarks]);

  return {
    state,
    located,
    remarks,
    offer: draft === undefined ? offer : undefined,
    show,
    begin() {
      const place = selection();
      if (place !== undefined) {
        state.start(place);
        return;
      }
      const [desk, text] = [deskRef.current, readRef.current(file)];
      const edge = desk?.getBoundingClientRect().top ?? 0;
      const first = text?.blocks.find(
        ({ element }) =>
          element.textContent.trim() !== '' && element.getBoundingClientRect().bottom > edge,
      );
      setTop(
        first === undefined || text === undefined ? undefined : placeUnder(first.element, text),
      );
      state.pick(true);
    },
    top,
  };
}
