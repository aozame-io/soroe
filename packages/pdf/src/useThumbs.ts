/** Draws the small pictures of the pages into their column while it is shown. */
import { useEffect, useRef } from '#jsx';

import { THUMB_CLASSES } from './classes';
import { createThumbs, type Thumbs } from './thumbs';
import type { Viewer } from './viewer';

type Options = {
  viewerRef: { current: Viewer | undefined };
  /** How many pictures there are; 0 while the column is not shown. */
  shown: number;
  /** The page the reader is on, from 1. */
  page: number;
  /** The name of a page for screen readers: `Page 3`. */
  label: (page: number) => string;
};

/** The ref of the column. */
export function useThumbs({ viewerRef, shown, page, label }: Options) {
  const panelRef = useRef<HTMLElement>(null);
  const thumbsRef = useRef<Thumbs | undefined>(undefined);
  const latestRef = useRef({ page, label });
  useEffect(() => {
    latestRef.current = { page, label };
  });
  // The pictures are made anew for another file, which has other pages
  useEffect(() => {
    const [panel, opened] = [panelRef.current, viewerRef.current?.opened()];
    if (shown === 0 || panel === null || opened === undefined) return undefined;
    const now = latestRef.current;
    const made = createThumbs(panel, {
      ...opened,
      classes: THUMB_CLASSES,
      label: now.label,
      current: now.page,
      onPick: (to) => viewerRef.current?.goTo(to),
    });
    thumbsRef.current = made;
    return () => {
      made.destroy();
      thumbsRef.current = undefined;
    };
  }, [shown, viewerRef]);
  useEffect(() => {
    thumbsRef.current?.setCurrent(page);
  }, [page]);
  useEffect(() => {
    thumbsRef.current?.setLabel(label);
  }, [label]);
  return panelRef;
}
